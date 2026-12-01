import { createClient } from "@supabase/supabase-js";
import { type ImageKind, toWebp } from "~/lib/storage.server";

const supabase = createClient(process.env.API_URL!, process.env.SERVICE_ROLE_KEY!, {
	auth: { persistSession: false },
});
const dryRun = process.argv.includes("--dry-run");
const CONCURRENCY = 8;

type Target = {
	table: "businesses" | "business_product_images" | "business_promotion_images";
	column: "logo_path" | "cover_path" | "storage_path";
	bucket: string;
	kind: ImageKind;
};

const targets: Target[] = [
	{ table: "businesses", column: "logo_path", bucket: "business-logos", kind: "logo" },
	{ table: "businesses", column: "cover_path", bucket: "business-covers", kind: "cover" },
	{ table: "business_product_images", column: "storage_path", bucket: "business-product-images", kind: "product" },
	{ table: "business_promotion_images", column: "storage_path", bucket: "business-promotion-images", kind: "promotion" },
];

async function convert({ table, column, bucket, kind }: Target, id: string, oldPath: string) {
	const newPath = oldPath.replace(/\.[^./]+$/, "") + ".webp";
	const { data: blob, error: downloadError } = await supabase.storage.from(bucket).download(oldPath);
	if (downloadError) throw new Error(`download ${bucket}/${oldPath}: ${downloadError.message}`);
	const body = await toWebp(await blob.arrayBuffer(), kind);
	if (dryRun) return { before: blob.size, after: body.length };
	const { error: uploadError } = await supabase.storage
		.from(bucket)
		.upload(newPath, body, { upsert: true, contentType: "image/webp" });
	if (uploadError) throw new Error(`upload ${bucket}/${newPath}: ${uploadError.message}`);
	const { error: updateError } = await supabase.from(table).update({ [column]: newPath }).eq("id", id);
	if (updateError) throw new Error(`update ${table}.${column} ${id}: ${updateError.message}`);
	await supabase.storage.from(bucket).remove([oldPath]);
	return { before: blob.size, after: body.length };
}

let before = 0;
let after = 0;
let failed = 0;
for (const target of targets) {
	const { data, error } = await supabase
		.from(target.table)
		.select(`id, ${target.column}`)
		.not(target.column, "is", null)
		.not(target.column, "like", "%.webp");
	if (error) throw error;
	const rows = data as unknown as Record<string, string>[];
	for (let i = 0; i < rows.length; i += CONCURRENCY) {
		const results = await Promise.allSettled(
			rows.slice(i, i + CONCURRENCY).map((row) => convert(target, row.id, row[target.column])),
		);
		for (const r of results) {
			if (r.status === "fulfilled") {
				before += r.value.before;
				after += r.value.after;
			} else {
				failed++;
				console.error(r.reason);
			}
		}
	}
	console.log(`${target.table}.${target.column}: ${rows.length} images`);
}
console.log(`${dryRun ? "[dry-run] " : ""}${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB, ${failed} failed`);
