import { createClient } from "@supabase/supabase-js";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const supabase = createClient(process.env.API_URL!, process.env.SERVICE_ROLE_KEY!, {
	auth: { persistSession: false },
});
const OWNER = "00000000-0000-0000-0000-000000000001";
const imageDir = process.argv[2];
const photos = readdirSync(imageDir).filter((f) => f.endsWith(".jpg")).sort();
let photoIndex = 0;
const nextPhoto = () => readFileSync(join(imageDir, photos[photoIndex++ % photos.length]));

const cities = [
	{ name: "Belo Horizonte", state: "MG", slug: "belo-horizonte", hoods: ["Savassi", "Lourdes", "Funcionários", "Pampulha", "Santa Tereza", "Buritis"] },
	{ name: "Contagem", state: "MG", slug: "contagem", hoods: ["Eldorado", "Industrial", "Riacho"] },
	{ name: "Nova Lima", state: "MG", slug: "nova-lima", hoods: ["Vila da Serra", "Centro", "Jardim Canadá"] },
];
const categories = ["Restaurantes", "Açaí e Sorvetes", "Padarias", "Pet Shop", "Beleza", "Mercados", "Farmácias", "Hamburguerias", "Pizzarias", "Serviços"];
const prefixes = ["Casa do", "Cantinho do", "Empório", "Point do", "Recanto", "Espaço", "Sabor do", "Mundo do"];
const nouns = ["João", "Sabor", "Bairro", "Mineiro", "Chef", "Sol", "Trem Bão", "Pão", "Açaí", "Bicho"];
const products = ["Combo Família", "Açaí 500ml", "Pão de Queijo (dz)", "X-Tudo", "Pizza Grande", "Banho e Tosa", "Corte Masculino", "Marmitex", "Suco Natural", "Bolo de Cenoura"];

const slugify = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

async function must<T>(p: PromiseLike<{ data: T; error: unknown }>): Promise<NonNullable<T>> {
	const { data, error } = await p;
	if (error) throw error;
	return data as NonNullable<T>;
}

async function upload(bucket: string, path: string) {
	const { error } = await supabase.storage.from(bucket).upload(path, nextPhoto(), { upsert: true, contentType: "image/jpeg" });
	if (error) throw error;
	return path;
}

const categoryRows = await must(
	supabase.from("business_categories").upsert(categories.map((name, i) => ({ name, slug: slugify(name), sort_order: i })), { onConflict: "slug" }).select("id"),
);
const hoodRows: { id: string; city_id: string }[] = [];
for (const [i, c] of cities.entries()) {
	const [city] = await must(supabase.from("cities").upsert({ name: c.name, state: c.state, slug: c.slug, sort_order: i }, { onConflict: "slug" }).select("id"));
	for (const [j, h] of c.hoods.entries()) {
		const existing = await must(supabase.from("neighborhoods").select("id, city_id").eq("city_id", city.id).eq("slug", slugify(h)));
		hoodRows.push(existing[0] ?? (await must(supabase.from("neighborhoods").insert({ city_id: city.id, name: h, slug: slugify(h), sort_order: j }).select("id, city_id")))[0]);
	}
}

const BUSINESSES = 60;
const expires = new Date(Date.now() + 365 * 86400e3).toISOString();
for (let i = 0; i < BUSINESSES; i++) {
	const name = `${prefixes[i % prefixes.length]} ${nouns[(i * 7) % nouns.length]} ${i + 1}`;
	const handle = slugify(name).slice(0, 30);
	const hood = hoodRows[i % hoodRows.length];
	await must(supabase.from("businesses").delete().eq("handle", handle));
	const [biz] = await must(
		supabase.from("businesses").insert({
			user_id: OWNER, handle, name,
			category_id: categoryRows[i % categoryRows.length].id,
			city_id: hood.city_id, neighborhood_id: hood.id,
			short_description: "Atendimento rápido, entrega no bairro e os melhores preços da região.",
			whatsapp: `3199${String(1000000 + i).slice(-7)}`,
			instagram: handle.replace(/-/g, ""),
			offers_delivery: i % 2 === 0,
			status: "approved",
			plan_tier: i % 4 === 0 ? "ouro" : "basico",
			plan_started_at: new Date().toISOString(),
			plan_expires_at: expires,
		}).select("id"),
	);
	const logo_path = await upload("business-logos", `${OWNER}/${biz.id}.jpg`);
	const cover_path = await upload("business-covers", `${OWNER}/${biz.id}.jpg`);
	await must(supabase.from("businesses").update({ logo_path, cover_path }).eq("id", biz.id));

	for (let p = 0; p < 6; p++) {
		const [prod] = await must(supabase.from("business_products").insert({
			business_id: biz.id, name: products[(i + p) % products.length],
			description: "Feito na hora com ingredientes frescos.", price_cents: 990 + p * 750, sort_order: p,
		}).select("id"));
		for (let k = 0; k < 2; k++) {
			const imageId = crypto.randomUUID();
			const storage_path = await upload("business-product-images", `${OWNER}/${biz.id}/${prod.id}/${imageId}.jpg`);
			await must(supabase.from("business_product_images").insert({ id: imageId, product_id: prod.id, storage_path, sort_order: k }));
		}
	}

	if (i % 3 === 0) {
		const [promo] = await must(supabase.from("business_promotions").insert({
			business_id: biz.id, title: "Terça em dobro", description: "Compre um, leve dois.", recurrence_days: 127,
		}).select("id"));
		const imageId = crypto.randomUUID();
		const storage_path = await upload("business-promotion-images", `${OWNER}/${biz.id}/${promo.id}/${imageId}.jpg`);
		await must(supabase.from("business_promotion_images").insert({ id: imageId, promotion_id: promo.id, storage_path }));
	}
}
console.log(`seeded ${BUSINESSES} businesses, ${categoryRows.length} categories, ${hoodRows.length} neighborhoods`);
