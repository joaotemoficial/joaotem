// Shared SEO meta builders. Pure (no server-only imports) so they can run in
// route `meta` functions on both server and client. Canonical/OG absolute URLs
// and images are passed in from loaders (see seo.server.ts → getSiteOrigin).

import { effectivePlanTier, type PlanTier } from "~/lib/plan";

export const SITE_NAME = "João Tem";
export const SITE_AREA = "Orós - CE";

type MetaDescriptor = Record<string, unknown>;

export function buildMeta({
	title,
	description,
	canonical,
	image,
	type = "website",
	robots,
}: {
	title: string;
	description: string;
	canonical?: string;
	image?: string | null;
	type?: "website" | "article" | "profile";
	robots?: string;
}): MetaDescriptor[] {
	const shareImage =
		image ?? (canonical ? new URL("/plan-cta-callout.jpeg", canonical).href : null);
	const tags: MetaDescriptor[] = [
		{ title },
		{ name: "description", content: description },
		{ property: "og:title", content: title },
		{ property: "og:description", content: description },
		{ property: "og:type", content: type },
		{ property: "og:site_name", content: SITE_NAME },
		{ property: "og:locale", content: "pt_BR" },
		{ name: "twitter:title", content: title },
		{ name: "twitter:description", content: description },
		{
			name: "twitter:card",
			content: shareImage ? "summary_large_image" : "summary",
		},
	];

	if (canonical) {
		tags.push({ tagName: "link", rel: "canonical", href: canonical });
		tags.push({ property: "og:url", content: canonical });
	}
	if (shareImage) {
		tags.push({ property: "og:image", content: shareImage });
		tags.push({ name: "twitter:image", content: shareImage });
	}
	if (robots) tags.push({ name: "robots", content: robots });

	return tags;
}

export function searchRobots(search: string): string | undefined {
	return new URLSearchParams(search).get("q") ? "noindex, follow" : undefined;
}

export function breadcrumbLd(items: { name: string; url: string }[]) {
	return {
		"script:ld+json": {
			"@context": "https://schema.org",
			"@type": "BreadcrumbList",
			itemListElement: items.map((item, i) => ({
				"@type": "ListItem",
				position: i + 1,
				name: item.name,
				item: item.url,
			})),
		},
	};
}

export function businessListLd(
	origin: string,
	businesses: {
		name: string;
		handle: string;
		plan_tier: PlanTier | null;
		plan_expires_at: string | null;
	}[],
) {
	return {
		"script:ld+json": {
			"@context": "https://schema.org",
			"@type": "ItemList",
			numberOfItems: businesses.length,
			itemListElement: businesses.map((b, i) => ({
				"@type": "ListItem",
				position: i + 1,
				name: b.name,
				...(effectivePlanTier(b) === "ouro"
					? { url: `${origin}/negocio/${b.handle}` }
					: {}),
			})),
		},
	};
}
