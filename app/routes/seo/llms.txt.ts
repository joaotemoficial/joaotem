import { PLAN_PRICING } from "~/lib/plan";
import { getSiteOrigin, listIndexablePages } from "~/lib/seo.server";
import { createSupabaseServerClient } from "~/utils/supabase.server";
import type { Route } from "./+types/llms.txt";

export async function loader({ request }: Route.LoaderArgs) {
	const origin = getSiteOrigin(request);
	const { supabaseClient: supabase } = createSupabaseServerClient(request);
	const { categories } = await listIndexablePages(supabase);

	const body = [
		"# João Tem",
		"",
		"> João Tem é o guia comercial online de Orós - CE: vitrine virtual e marketplace local que reúne empresas, profissionais, produtos, serviços e promoções de Orós e região. O cliente encontra o negócio e fala direto com ele pelo WhatsApp.",
		"",
		"- Área atendida: Orós - CE e região.",
		"- Para clientes: busca de negócios por categoria e por bairro, promoções do dia e vitrines com produtos. O cliente monta a sacola na vitrine e envia o pedido pronto para o WhatsApp do negócio. Venda, pagamento e entrega são responsabilidade do próprio negócio.",
		`- Para negócios: crie uma conta, cadastre o negócio e escolha um plano (${PLAN_PRICING.basico.name} ${PLAN_PRICING.basico.price}/mês ou ${PLAN_PRICING.ouro.name} ${PLAN_PRICING.ouro.price}/mês). A equipe do João Tem entra em contato pelo WhatsApp para finalizar o pagamento e ativar o plano. Não há comissão por venda.`,
		"- Contato: WhatsApp (88) 92182-2102, e-mail joaotemoficial@gmail.com.",
		"",
		"## Páginas",
		"",
		`- [Negócios](${origin}/negocios): todos os negócios de Orós cadastrados no João Tem`,
		`- [Promoções](${origin}/promocoes): promoções ativas hoje`,
		`- [Planos](${origin}/planos): planos e preços para anunciar um negócio`,
		`- [Sobre](${origin}/sobre): o que é o João Tem, como funciona e contato`,
		`- [Termos de Uso](${origin}/termos): regras de uso e privacidade`,
		"",
		"## Categorias",
		"",
		...categories.map(
			(c) =>
				`- [${c.name}](${origin}/categoria/${c.slug}): ${c.count} ${c.count === 1 ? "negócio" : "negócios"}`,
		),
		"",
	].join("\n");

	return new Response(body, {
		headers: {
			"Content-Type": "text/markdown; charset=utf-8",
			"Cache-Control": "public, max-age=3600",
		},
	});
}
