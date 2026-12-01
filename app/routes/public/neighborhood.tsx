import { Link, useLoaderData } from "react-router";
import { BusinessCard } from "~/components/business/business-card";
import { SiteHeader } from "~/components/nav/site-header";
import { getSessionAndProfile } from "~/lib/auth.server";
import {
	SITE_NAME,
	breadcrumbLd,
	buildMeta,
	businessListLd,
} from "~/lib/seo";
import { canonicalFor, getSiteOrigin } from "~/lib/seo.server";
import { getPublicUrl } from "~/lib/storage.server";
import * as businessesRepo from "~/repositories/businesses";
import * as neighborhoodsRepo from "~/repositories/neighborhoods";
import { isError } from "~/types";
import type { Route } from "./+types/neighborhood";

function neighborhoodIntro(name: string, area: string, count: number) {
	if (count === 0)
		return `Ainda não há negócios no bairro ${name}, em ${area}, no ${SITE_NAME}.`;
	return `${count} ${count === 1 ? "negócio" : "negócios"} no bairro ${name}, em ${area}. Veja os contatos e fale direto pelo WhatsApp.`;
}

export const meta: Route.MetaFunction = ({ data }) => {
	if (!data?.neighborhood)
		return [{ title: `Bairro — ${SITE_NAME}` }];
	const { neighborhood, businesses, canonical, origin } = data;
	const city = Array.isArray(neighborhood.cities)
		? neighborhood.cities[0]
		: neighborhood.cities;
	const area = `${city?.name} - ${city?.state}`;
	return [
		...buildMeta({
			title: `Negócios no bairro ${neighborhood.name} em ${area} | ${SITE_NAME}`,
			description: neighborhoodIntro(neighborhood.name, area, businesses.length),
			canonical,
			robots: businesses.length === 0 ? "noindex, follow" : undefined,
		}),
		businessListLd(origin, businesses),
		breadcrumbLd([
			{ name: SITE_NAME, url: `${origin}/` },
			{ name: "Negócios", url: `${origin}/negocios` },
			{ name: neighborhood.name, url: canonical },
		]),
	];
};

export async function loader({ params, request }: Route.LoaderArgs) {
	const ctx = await getSessionAndProfile(request);
	const result = await neighborhoodsRepo.getBySlug({
		supabase: ctx.supabase,
		citySlug: params.citySlug,
		neighborhoodSlug: params.slug,
	});
	if (isError(result)) throw new Response(result.error, { status: 500 });
	if (!result.success)
		throw new Response("Bairro não encontrado", { status: 404 });

	const businesses = await businessesRepo.listPublicGoldFirstThenBasico({
		supabase: ctx.supabase,
		neighborhoodId: result.success.id,
		limit: 60,
	});
	if (isError(businesses)) throw new Response(businesses.error, { status: 500 });

	return {
		canonical: canonicalFor(request),
		origin: getSiteOrigin(request),
		user: ctx.user
			? { id: ctx.user.id, email: ctx.user.email ?? null }
			: null,
		profile: ctx.profile,
		neighborhood: result.success,
		businesses: businesses.success.map((b) => ({
			...b,
			logo_url: getPublicUrl(ctx.supabase, "business-logos", b.logo_path),
			cover_url: getPublicUrl(ctx.supabase, "business-covers", b.cover_path),
		})),
	};
}

export default function NeighborhoodPage() {
	const { user, profile, neighborhood, businesses } =
		useLoaderData<typeof loader>();
	const city = Array.isArray(neighborhood.cities)
		? neighborhood.cities[0]
		: neighborhood.cities;
	return (
		<div className="min-h-svh bg-background">
			<SiteHeader user={user} role={profile?.role} />
			<main className="mx-auto max-w-6xl px-4 py-8">
				<p className="text-xs uppercase tracking-wide text-muted-foreground">
					Bairro
				</p>
				<h1 className="text-2xl font-semibold tracking-tight">
					{neighborhood.name}
				</h1>
				<p className="text-sm text-muted-foreground">
					{city?.name} - {city?.state}
				</p>
				<p className="mt-1 text-sm text-muted-foreground">
					{neighborhoodIntro(
						neighborhood.name,
						`${city?.name} - ${city?.state}`,
						businesses.length,
					)}
				</p>
				<div className="pt-6">
					{businesses.length === 0 ? (
						<div className="rounded-2xl border border-dashed border-border/70 px-6 py-12 text-center">
							<p className="text-sm text-muted-foreground">
								Nenhum negócio neste bairro ainda.
							</p>
						</div>
					) : (
						<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
							{businesses.map((b, i) => (
								<li key={b.id}>
									<BusinessCard
										priority={i === 0}
										business={b}
										logoUrl={b.logo_url}
										coverUrl={b.cover_url}
									/>
								</li>
							))}
						</ul>
					)}
				</div>
				<div className="pt-10 text-center">
					<Link
						to="/"
						className="text-sm text-muted-foreground underline-offset-4 hover:underline"
					>
						← Voltar à página inicial
					</Link>
				</div>
			</main>
		</div>
	);
}
