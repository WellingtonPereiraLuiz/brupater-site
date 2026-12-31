import type { MetadataRoute } from "next";
import { URL_SITE } from "@/lib/seo";

export const dynamic = "force-static";

/* lista das páginas públicas, para o Google achar todas */
export default function sitemap(): MetadataRoute.Sitemap {
  const agora = new Date();
  return [
    { url: URL_SITE + "/", lastModified: agora, changeFrequency: "weekly", priority: 1 },
    { url: URL_SITE + "/portfolio", lastModified: agora, changeFrequency: "weekly", priority: 0.9 },
    { url: URL_SITE + "/encomendas", lastModified: agora, changeFrequency: "monthly", priority: 0.8 },
    { url: URL_SITE + "/agenda", lastModified: agora, changeFrequency: "weekly", priority: 0.7 },
  ];
}
