/*
 * SEO: o que o Google e as redes sociais leem do site.
 * O endereço oficial vem de NEXT_PUBLIC_SITE_URL (workflow da Hostinger) e, se faltar,
 * é brupater.com: assim o endereço "canônico" nunca sai vazio.
 * Os textos usam o perfil padrão (o HTML é gerado antes do painel carregar).
 */
import type { Metadata } from "next";
import { PADRAO } from "@/lib/conteudo/padrao";

export const URL_SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://brupater.com").replace(/\/+$/, "");

const p = PADRAO.perfil;
const arroba = String(p.handle || "").replace(/^@+/, "");

/* jeitos como as pessoas procuram a Bru: nome, apelido e @ do Instagram */
export const NOMES = [p.nome, "Bru Pater", "brupater", "@" + arroba];

export const DESCRICAO =
  p.nome + " (Bru Pater, @" + arroba + "): ilustradora e designer gráfica. " +
  "Ilustração de personagens, pôsteres, capas e identidade visual sob encomenda. " +
  "Veja o portfólio, a agenda de comissões e monte sua encomenda com o preço na hora.";

export const IMAGEM_OG = { url: "/og-brupater.jpg", width: 1200, height: 630, alt: "Ilustração de " + p.nome };

/* metadados de uma página: título, descrição, endereço canônico e cartão de compartilhamento */
export function metaPagina(caminho: string, titulo: string | null, descricao: string): Metadata {
  const tituloCompleto = titulo ? titulo + " · " + p.nome : p.nome + " · Ilustradora e designer gráfica";
  return {
    ...(titulo ? { title: titulo } : {}),
    description: descricao,
    alternates: { canonical: caminho },
    openGraph: {
      type: caminho === "/" ? "profile" : "website",
      locale: "pt_BR",
      url: caminho,
      siteName: p.nome,
      title: tituloCompleto,
      description: descricao,
      images: [IMAGEM_OG],
    },
    twitter: { card: "summary_large_image", title: tituloCompleto, description: descricao, images: [IMAGEM_OG.url] },
  };
}

/* dados estruturados (schema.org): dizem ao Google quem é a pessoa por trás do site */
export function dadosEstruturados() {
  const insta = String(p.instagram || arroba).replace(/^@+/, "");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": URL_SITE + "/#site",
        url: URL_SITE + "/",
        name: p.nome,
        alternateName: NOMES.slice(1),
        inLanguage: "pt-BR",
        publisher: { "@id": URL_SITE + "/#pessoa" },
      },
      {
        "@type": "Person",
        "@id": URL_SITE + "/#pessoa",
        name: p.nome,
        alternateName: NOMES.slice(1),
        url: URL_SITE + "/",
        image: URL_SITE + "/assets/avatar.webp",
        jobTitle: "Ilustradora e designer gráfica",
        knowsAbout: ["Ilustração", "Design gráfico", "Identidade visual", "Character design", "Pôsteres"],
        sameAs: insta ? ["https://www.instagram.com/" + insta + "/"] : [],
      },
    ],
  };
}
