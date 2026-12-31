import type { MetadataRoute } from "next";
import { URL_SITE } from "@/lib/seo";

export const dynamic = "force-static";

/* o Google pode ver tudo, menos o painel e a página de apresentação da Bru */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/apresentacao", "/erro", "/manutencao"] }],
    sitemap: URL_SITE + "/sitemap.xml",
    host: URL_SITE,
  };
}
