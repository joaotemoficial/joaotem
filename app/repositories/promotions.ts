import type { Database } from "~/database.types";
import type { Supabase } from "~/lib/storage.server";
import { error, success } from "~/types";

export type PromotionInsert =
	Database["public"]["Tables"]["business_promotions"]["Insert"];
export type PromotionUpdate =
	Database["public"]["Tables"]["business_promotions"]["Update"];

const PROMOTION_FIELDS = `
  id, business_id, title, description, schedule_note,
  recurrence_days, starts_at, ends_at, sort_order, is_active,
  created_at, updated_at,
  images:business_promotion_images(id, storage_path, alt_text, sort_order)
`;

export async function listByBusiness({
	supabase,
	businessId,
}: {
	supabase: Supabase;
	businessId: string;
}) {
	const { data, error: queryError } = await supabase
		.from("business_promotions")
		.select(PROMOTION_FIELDS)
		.eq("business_id", businessId)
		.is("deleted_at", null)
		.order("sort_order", { ascending: true })
		.order("created_at", { ascending: false });
	if (queryError) return error(queryError.message);
	return success(data ?? []);
}

const PUBLIC_FEED_FIELDS = `
  id, title, description, schedule_note, sort_order, created_at,
  business:businesses(id, handle, name, whatsapp, logo_path, city:cities(name, state), neighborhood:neighborhoods(name)),
  images:business_promotion_images(id, storage_path, alt_text, sort_order)
`;

export async function listPublicActiveToday({
	supabase,
	businessId,
}: {
	supabase: Supabase;
	businessId: string;
}) {
	const { data, error: queryError } = await supabase
		.rpc("list_promotions_today", { p_business_id: businessId })
		.select(PROMOTION_FIELDS)
		.order("sort_order", { ascending: true })
		.order("created_at", { ascending: false });
	if (queryError) return error(queryError.message);
	return success(data ?? []);
}

export async function listPublicTodayFeed({
	supabase,
	q,
	limit,
	offset = 0,
}: {
	supabase: Supabase;
	q?: string;
	limit: number;
	offset?: number;
}) {
	const { data, error: queryError } = await supabase
		.rpc("list_promotions_today", { p_q: q, p_limit: limit, p_offset: offset })
		.select(PUBLIC_FEED_FIELDS)
		.order("sort_order", { ascending: true })
		.order("created_at", { ascending: false });
	if (queryError) return error(queryError.message);
	return success(data ?? []);
}

export async function countPublicTodayFeed({
	supabase,
	q,
}: {
	supabase: Supabase;
	q?: string;
}) {
	const { count, error: queryError } = await supabase.rpc(
		"list_promotions_today",
		{ p_q: q },
		{ head: true, get: true, count: "exact" },
	);
	if (queryError) return error(queryError.message);
	return success(count ?? 0);
}

// Number of non-deleted promotions on a business — for owner-side quota.
export async function countByBusiness({
	supabase,
	businessId,
}: {
	supabase: Supabase;
	businessId: string;
}) {
	const { count, error: queryError } = await supabase
		.from("business_promotions")
		.select("id", { head: true, count: "exact" })
		.eq("business_id", businessId)
		.is("deleted_at", null);
	if (queryError) return error(queryError.message);
	return success(count ?? 0);
}

export async function getByIdForOwner({
	supabase,
	id,
	businessId,
}: {
	supabase: Supabase;
	id: string;
	businessId: string;
}) {
	const { data, error: queryError } = await supabase
		.from("business_promotions")
		.select(PROMOTION_FIELDS)
		.eq("id", id)
		.eq("business_id", businessId)
		.is("deleted_at", null)
		.maybeSingle();
	if (queryError) return error(queryError.message);
	return success(data);
}

export async function create({
	supabase,
	values,
}: {
	supabase: Supabase;
	values: PromotionInsert;
}) {
	const { data, error: queryError } = await supabase
		.from("business_promotions")
		.insert(values)
		.select("id")
		.single();
	if (queryError) return error(queryError.message);
	return success(data);
}

export async function update({
	supabase,
	id,
	values,
}: {
	supabase: Supabase;
	id: string;
	values: PromotionUpdate;
}) {
	const { error: queryError } = await supabase
		.from("business_promotions")
		.update(values)
		.eq("id", id);
	if (queryError) return error(queryError.message);
	return success(true);
}

export async function softDelete({
	supabase,
	id,
}: {
	supabase: Supabase;
	id: string;
}) {
	const { error: queryError } = await supabase
		.from("business_promotions")
		.update({ deleted_at: new Date().toISOString(), is_active: false })
		.eq("id", id);
	if (queryError) return error(queryError.message);
	return success(true);
}

export async function addImage({
	supabase,
	promotionId,
	storagePath,
	altText,
	sortOrder,
}: {
	supabase: Supabase;
	promotionId: string;
	storagePath: string;
	altText?: string | null;
	sortOrder?: number;
}) {
	const { data, error: queryError } = await supabase
		.from("business_promotion_images")
		.insert({
			promotion_id: promotionId,
			storage_path: storagePath,
			alt_text: altText ?? null,
			sort_order: sortOrder ?? 0,
		})
		.select("id")
		.single();
	if (queryError) return error(queryError.message);
	return success(data);
}

export async function removeImage({
	supabase,
	imageId,
}: {
	supabase: Supabase;
	imageId: string;
}) {
	const { error: queryError } = await supabase
		.from("business_promotion_images")
		.delete()
		.eq("id", imageId);
	if (queryError) return error(queryError.message);
	return success(true);
}
