import type { Viewport } from "next";
import { Inicio } from "@/components/paginas/inicio/Inicio";
import { PADRAO } from "@/lib/conteudo/padrao";
import { dadosEstruturados } from "@/lib/seo";

export const viewport: Viewport = { themeColor: PADRAO.aparencia.cores.papel };

export default function Page() {
  return (
    <>
      {/* quem é a Bru, para o Google (nome, apelidos, Instagram) */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dadosEstruturados()).replace(/</g, "\\u003c") }} />
      <Inicio />
    </>
  );
}
