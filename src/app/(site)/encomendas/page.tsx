import { metaPagina } from "@/lib/seo";
import type { Metadata, Viewport } from "next";
import { Encomendas } from "@/components/paginas/Encomendas";
import { PADRAO } from "@/lib/conteudo/padrao";

export const metadata: Metadata = metaPagina("/encomendas", "Encomendas", "Encomende sua ilustração com " + PADRAO.perfil.nome + " (Bru Pater): personagem, cenário ou capa de livro, com o preço calculado na hora.");
export const viewport: Viewport = { themeColor: PADRAO.aparencia.cores.noite };

export default function Page() {
  return <Encomendas />;
}
