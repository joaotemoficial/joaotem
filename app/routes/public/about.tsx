import { Link, useLoaderData } from "react-router";
import { Mail } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { SiteFooter } from "~/components/nav/site-footer";
import { SiteHeader } from "~/components/nav/site-header";
import { getSessionAndProfile } from "~/lib/auth.server";
import { ACTIVATION_WHATSAPP, PLAN_PRICING } from "~/lib/plan";
import { SITE_AREA, SITE_NAME, buildMeta } from "~/lib/seo";
import { canonicalFor } from "~/lib/seo.server";
import type { Route } from "./+types/about";

export const meta: Route.MetaFunction = ({ data }) =>
	buildMeta({
		title: `Sobre o João Tem, guia comercial de ${SITE_AREA} | ${SITE_NAME}`,
		description: `O que é o João Tem, como funciona para clientes e negócios de ${SITE_AREA} e como falar com a equipe.`,
		canonical: data?.canonical,
	});

export async function loader({ request }: Route.LoaderArgs) {
	const ctx = await getSessionAndProfile(request);
	return {
		canonical: canonicalFor(request),
		user: ctx.user ? { id: ctx.user.id, email: ctx.user.email ?? null } : null,
		profile: ctx.profile,
	};
}

const linkClass =
	"font-medium text-primary underline-offset-4 hover:underline";

export default function About() {
	const { user, profile } = useLoaderData<typeof loader>();

	return (
		<div className="flex min-h-svh flex-col bg-background">
			<SiteHeader user={user} role={profile?.role} />

			<section className="border-b border-border/60 bg-secondary/40">
				<div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
					<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
						Sobre o João Tem
					</h1>
					<p className="mt-3 text-base leading-relaxed text-muted-foreground">
						O João Tem é o guia comercial online de {SITE_AREA}: uma
						plataforma de guia comercial, vitrine virtual e marketplace local
						que divulga empresas, profissionais, produtos e serviços de Orós e
						região.
					</p>
				</div>
			</section>

			<main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-4 py-12">
				<section>
					<h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
						Onde atua
					</h2>
					<p className="mt-3 text-sm leading-relaxed text-muted-foreground">
						Em {SITE_AREA} e região. Os negócios ficam organizados por
						categoria e por bairro em{" "}
						<Link to="/negocios" className={linkClass}>
							Negócios
						</Link>
						.
					</p>
				</section>

				<section>
					<h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
						Para quem procura
					</h2>
					<ul className="mt-3 grid list-disc gap-1.5 pl-5 text-sm leading-relaxed text-muted-foreground marker:text-primary/60">
						<li>
							Encontre lojas, serviços, promoções e contatos sem precisar
							procurar em vários lugares.
						</li>
						<li>
							Veja as{" "}
							<Link to="/promocoes" className={linkClass}>
								promoções ativas hoje
							</Link>{" "}
							nos negócios da cidade.
						</li>
						<li>
							Na vitrine de um negócio, monte a sacola e envie o pedido pronto
							pelo WhatsApp.
						</li>
						<li>
							A venda, o pagamento e a entrega são feitos pelo próprio
							negócio, que é o responsável por eles.
						</li>
					</ul>
				</section>

				<section>
					<h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
						Para negócios
					</h2>
					<ul className="mt-3 grid list-disc gap-1.5 pl-5 text-sm leading-relaxed text-muted-foreground marker:text-primary/60">
						<li>
							Crie uma conta, cadastre o seu negócio e escolha um plano:{" "}
							{PLAN_PRICING.basico.name} ({PLAN_PRICING.basico.price}/mês),
							para aparecer na busca do WhatsApp e no portal, ou{" "}
							{PLAN_PRICING.ouro.name} ({PLAN_PRICING.ouro.price}/mês), com
							vitrine online de produtos, destaque nas buscas, promoções da
							semana e divulgação nas redes do João Tem.
						</li>
						<li>
							Após o cadastro, a equipe do João Tem entra em contato pelo
							WhatsApp para finalizar o pagamento e ativar o plano.
						</li>
						<li>
							O João Tem não cobra comissão por venda: os pedidos chegam
							direto no WhatsApp do negócio.
						</li>
					</ul>
					<p className="mt-3 text-sm">
						<Link to="/planos" className={linkClass}>
							Ver planos
						</Link>
					</p>
				</section>

				<section id="contato" className="scroll-mt-20">
					<h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
						Contato
					</h2>
					<div className="mt-4 flex flex-col gap-3 rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
						<a
							href={`https://wa.me/${ACTIVATION_WHATSAPP}`}
							className="inline-flex items-center gap-2 text-sm font-medium text-foreground transition-colors hover:text-primary"
						>
							<FaWhatsapp className="size-4 text-primary" />
							WhatsApp (88) 92182-2102
						</a>
						<a
							href="mailto:joaotemoficial@gmail.com"
							className="inline-flex items-center gap-2 text-sm font-medium text-foreground transition-colors hover:text-primary"
						>
							<Mail className="size-4 text-primary" />
							joaotemoficial@gmail.com
						</a>
					</div>
				</section>
			</main>

			<SiteFooter />
		</div>
	);
}
