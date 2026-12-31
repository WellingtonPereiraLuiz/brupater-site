import { metaPagina } from "@/lib/seo";
import type { Metadata, Viewport } from "next";
import { Portfolio } from "@/components/paginas/Portfolio";
import { PADRAO } from "@/lib/conteudo/padrao";

export const metadata: Metadata = metaPagina("/portfolio", "Portfólio", "Portfólio de " + PADRAO.perfil.nome + " (Bru Pater, @" + PADRAO.perfil.handle + "): personagens, pôsteres, ilustrações e estudos.");
export const viewport: Viewport = { themeColor: PADRAO.aparencia.cores.noite };

export default function Page() {
  return <Portfolio />;
}
