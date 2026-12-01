import { effectivePlanTier } from "~/lib/plan";
import type { Supabase } from "~/lib/storage.server";
import * as businessesRepo from "~/repositories/businesses";
import * as categoriesRepo from "~/repositories/categories";
import * as neighborhoodsRepo from "~/repositories/neighborhoods";
import { isError } from "~/types";

// Resolve the public site origin (scheme + host, no trailing slash) used to
// build absolute canonical/OG URLs and sitemap entries. Prefers the SITE_URL
// env var (set this in production behind a proxy/CDN where request.url may be
// the internal origin); falls back to the incoming request origin for local
// dev and preview deploys.
export function getSiteOrigin(request: Request): string {
	const fromEnv = process.env.SITE_URL?.replace(/\/+$/, "");
	if (fromEnv) return fromEnv;
	return new URL(request.url).origin;
}

// Absolute canonical URL for the current request path (query string dropped —
// canonicals should point at the clean, indexable URL).
export function canonicalFor(request: Request, pathname?: string): string {
	const url = new URL(request.url);
	const page = Number(url.searchParams.get("page"));
	const query = !pathname && page > 1 ? `?page=${page}` : "";
	return `${getSiteOrigin(request)}${pathname ?? url.pathname}${query}`;
}

type Listed = { id: string; lastmod: string; count: number };

type IndexableRow = {
	created_at: string;
	updated_at: string | null;
	category_id: string;
	neighborhood_id: string;
};

function latestBy(
	rows: IndexableRow[],
	key: "category_id" | "neighborhood_id",
) {
	const byKey = new Map<string, Listed>();
	for (const row of rows) {
		const id = row[key];
		const lastmod = row.updated_at ?? row.created_at;
		const prev = byKey.get(id);
		byKey.set(id, {
			id,
			lastmod: prev && prev.lastmod > lastmod ? prev.lastmod : lastmod,
			count: (prev?.count ?? 0) + 1,
		});
	}
	return byKey;
}

export async function listIndexablePages(supabase: Supabase) {
	const [businesses, categories, neighborhoods] = await Promise.all([
		businessesRepo.listIndexable({ supabase }),
		categoriesRepo.listActive({ supabase }),
		neighborhoodsRepo.listAll({ supabase }),
	]);
	if (isError(businesses)) throw new Response(businesses.error, { status: 500 });
	if (isError(categories)) throw new Response(categories.error, { status: 500 });
	if (isError(neighborhoods))
		throw new Response(neighborhoods.error, { status: 500 });

	const listed = businesses.success;
	const byCategory = latestBy(listed, "category_id");
	const byNeighborhood = latestBy(listed, "neighborhood_id");

	return {
		businesses: listed
			.filter((b) => effectivePlanTier(b) === "ouro")
			.map((b) => ({ handle: b.handle, lastmod: b.updated_at ?? b.created_at })),
		categories: categories.success.flatMap((c) => {
			const hit = byCategory.get(c.id);
			return hit ? [{ ...c, lastmod: hit.lastmod, count: hit.count }] : [];
		}),
		neighborhoods: neighborhoods.success.flatMap((n) => {
			const hit = byNeighborhood.get(n.id);
			const city = Array.isArray(n.cities) ? n.cities[0] : n.cities;
			return hit && city?.slug
				? [{ ...n, city, lastmod: hit.lastmod, count: hit.count }]
				: [];
		}),
	};
}
