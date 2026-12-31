import { metaPagina } from "@/lib/seo";
import type { Metadata, Viewport } from "next";
import { AgendaPagina } from "@/components/paginas/AgendaPagina";
import { PADRAO } from "@/lib/conteudo/padrao";

export const metadata: Metadata = metaPagina("/agenda", "Agenda", "Agenda de comissões de " + PADRAO.perfil.nome + " (Bru Pater): quando abre, quantas vagas e como anda a fila de encomendas.");
export const viewport: Viewport = { themeColor: PADRAO.aparencia.cores.noite };

export default function Page() {
  return <AgendaPagina />;
}
