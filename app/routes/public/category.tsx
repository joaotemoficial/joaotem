import { Link, useLoaderData } from "react-router";
import { BusinessCard } from "~/components/business/business-card";
import { SiteHeader } from "~/components/nav/site-header";
import { getSessionAndProfile } from "~/lib/auth.server";
import {
	SITE_AREA,
	SITE_NAME,
	breadcrumbLd,
	buildMeta,
	businessListLd,
} from "~/lib/seo";
import { canonicalFor, getSiteOrigin } from "~/lib/seo.server";
import { getPublicUrl } from "~/lib/storage.server";
import * as businessesRepo from "~/repositories/businesses";
import * as categoriesRepo from "~/repositories/categories";
import { isError } from "~/types";
import type { Route } from "./+types/category";

function categoryIntro(name: string, count: number) {
	if (count === 0)
		return `Ainda não há negócios na categoria ${name} em ${SITE_AREA} no ${SITE_NAME}.`;
	return `${count} ${count === 1 ? "negócio" : "negócios"} na categoria ${name} em ${SITE_AREA}. Veja os contatos e fale direto pelo WhatsApp.`;
}

export const meta: Route.MetaFunction = ({ data }) => {
	if (!data?.category)
		return [{ title: `Categoria — ${SITE_NAME}` }];
	const { category, businesses, canonical, origin } = data;
	return [
		...buildMeta({
			title: `${category.name} em ${SITE_AREA} | ${SITE_NAME}`,
			description: categoryIntro(category.name, businesses.length),
			canonical,
			robots: businesses.length === 0 ? "noindex, follow" : undefined,
		}),
		businessListLd(origin, businesses),
		breadcrumbLd([
			{ name: SITE_NAME, url: `${origin}/` },
			{ name: "Negócios", url: `${origin}/negocios` },
			{ name: category.name, url: canonical },
		]),
	];
};

export async function loader({ params, request }: Route.LoaderArgs) {
	const ctx = await getSessionAndProfile(request);
	const categoryResult = await categoriesRepo.getBySlug({
		supabase: ctx.supabase,
		slug: params.slug,
	});
	if (isError(categoryResult))
		throw new Response(categoryResult.error, { status: 500 });
	if (!categoryResult.success)
		throw new Response("Categoria não encontrada", { status: 404 });

	const businesses = await businessesRepo.listPublicGoldFirstThenBasico({
		supabase: ctx.supabase,
		categoryId: categoryResult.success.id,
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
		category: categoryResult.success,
		businesses: businesses.success.map((b) => ({
			...b,
			logo_url: getPublicUrl(ctx.supabase, "business-logos", b.logo_path),
			cover_url: getPublicUrl(ctx.supabase, "business-covers", b.cover_path),
		})),
	};
}

export default function CategoryPage() {
	const { user, profile, category, businesses } = useLoaderData<typeof loader>();
	return (
		<div className="min-h-svh bg-background">
			<SiteHeader user={user} role={profile?.role} />
			<main className="mx-auto max-w-6xl px-4 py-8">
				<p className="text-xs uppercase tracking-wide text-muted-foreground">
					Categoria
				</p>
				<h1 className="text-2xl font-semibold tracking-tight">{category.name}</h1>
				<p className="mt-1 text-sm text-muted-foreground">
					{categoryIntro(category.name, businesses.length)}
				</p>
				<div className="pt-6">
					{businesses.length === 0 ? (
						<div className="rounded-2xl border border-dashed border-border/70 px-6 py-12 text-center">
							<p className="text-sm text-muted-foreground">
								Nenhum negócio nesta categoria ainda.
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
