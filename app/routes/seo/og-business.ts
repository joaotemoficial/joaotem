import sharp from "sharp";
import { effectivePlanTier } from "~/lib/plan";
import { getPublicUrl } from "~/lib/storage.server";
import * as businessesRepo from "~/repositories/businesses";
import { isError } from "~/types";
import { createSupabaseServerClient } from "~/utils/supabase.server";
import type { Route } from "./+types/og-business";

export async function loader({ params, request }: Route.LoaderArgs) {
	const handle = params.file.match(/^(.+)\.jpg$/)?.[1];
	if (!handle) throw new Response("Not found", { status: 404 });

	const { supabaseClient: supabase } = createSupabaseServerClient(request);
	const result = await businessesRepo.getByHandle({ supabase, handle });
	if (isError(result)) throw new Response(result.error, { status: 500 });
	const business = result.success;
	if (!business || effectivePlanTier(business) !== "ouro")
		throw new Response("Not found", { status: 404 });

	const source = business.cover_path
		? getPublicUrl(supabase, "business-covers", business.cover_path)
		: getPublicUrl(supabase, "business-logos", business.logo_path);
	if (!source) throw new Response("Not found", { status: 404 });

	const upstream = await fetch(source);
	if (!upstream.ok) throw new Response("Not found", { status: 404 });

	const jpeg = await sharp(Buffer.from(await upstream.arrayBuffer()))
		.rotate()
		.resize(1200, 630, {
			fit: business.cover_path ? "cover" : "contain",
			background: "#ffffff",
		})
		.flatten({ background: "#ffffff" })
		.jpeg({ quality: 80, mozjpeg: true })
		.toBuffer();

	return new Response(new Uint8Array(jpeg), {
		headers: {
			"Content-Type": "image/jpeg",
			"Cache-Control":
				"public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
		},
	});
}
