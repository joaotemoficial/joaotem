import type { SupabaseClient } from "@supabase/supabase-js";
import sharp from "sharp";
import type { Database } from "~/database.types";
import { error, isError, success } from "~/types";

export type Supabase = SupabaseClient<Database>;
export type BusinessImageBucket = "business-logos" | "business-covers";
export const PRODUCT_IMAGE_BUCKET = "business-product-images" as const;
export const PROMOTION_IMAGE_BUCKET = "business-promotion-images" as const;

const MAX_EDGE_PX = {
	logo: 256,
	cover: 1280,
	product: 1024,
	promotion: 1024,
} as const;

export type ImageKind = keyof typeof MAX_EDGE_PX;

export function toWebp(input: ArrayBuffer | Buffer, kind: ImageKind) {
	const edge = MAX_EDGE_PX[kind];
	return sharp(input, { animated: true, limitInputPixels: 100_000_000 })
		.rotate()
		.resize(edge, edge, { fit: "inside", withoutEnlargement: true })
		.webp({ quality: 78 })
		.toBuffer();
}

async function uploadWebp(
	supabase: Supabase,
	bucket: string,
	pathWithoutExt: string,
	file: File,
	kind: ImageKind,
) {
	const path = `${pathWithoutExt}.webp`;
	const body = await toWebp(await file.arrayBuffer(), kind).catch(() => null);
	if (!body) return error("Imagem inválida");
	const { error: uploadError } = await supabase.storage
		.from(bucket)
		.upload(path, body, { upsert: true, contentType: "image/webp" });
	if (uploadError) return error(uploadError.message);
	const { data } = supabase.storage.from(bucket).getPublicUrl(path);
	return success({ path, publicUrl: data.publicUrl });
}

export async function uploadBusinessImage({
	supabase,
	bucket,
	userId,
	businessId,
	file,
}: {
	supabase: Supabase;
	bucket: BusinessImageBucket;
	userId: string;
	businessId: string;
	file: File;
}) {
	const upload = await uploadWebp(
		supabase,
		bucket,
		`${userId}/${businessId}-${crypto.randomUUID()}`,
		file,
		bucket === "business-logos" ? "logo" : "cover",
	);
	if (isError(upload)) return upload;
	const { data: previous } = await supabase.storage
		.from(bucket)
		.list(userId, { search: businessId });
	const stale = (previous ?? [])
		.map((object) => `${userId}/${object.name}`)
		.filter((path) => path !== upload.success.path);
	if (stale.length > 0) await supabase.storage.from(bucket).remove(stale);
	return upload;
}

export async function uploadProductImage({
	supabase,
	userId,
	businessId,
	productId,
	imageId,
	file,
}: {
	supabase: Supabase;
	userId: string;
	businessId: string;
	productId: string;
	imageId: string;
	file: File;
}) {
	return uploadWebp(
		supabase,
		PRODUCT_IMAGE_BUCKET,
		`${userId}/${businessId}/${productId}/${imageId}`,
		file,
		"product",
	);
}

export async function uploadPromotionImage({
	supabase,
	userId,
	businessId,
	promotionId,
	imageId,
	file,
}: {
	supabase: Supabase;
	userId: string;
	businessId: string;
	promotionId: string;
	imageId: string;
	file: File;
}) {
	return uploadWebp(
		supabase,
		PROMOTION_IMAGE_BUCKET,
		`${userId}/${businessId}/${promotionId}/${imageId}`,
		file,
		"promotion",
	);
}

export async function deleteFromBucket({
	supabase,
	bucket,
	path,
}: {
	supabase: Supabase;
	bucket: string;
	path: string;
}) {
	const { error: deleteError } = await supabase.storage
		.from(bucket)
		.remove([path]);
	if (deleteError) return error(deleteError.message);
	return success(true);
}

export function getPublicUrl(
	supabase: Supabase,
	bucket: string,
	path: string | null,
): string | null {
	if (!path) return null;
	const { data } = supabase.storage.from(bucket).getPublicUrl(path);
	return data.publicUrl;
}
