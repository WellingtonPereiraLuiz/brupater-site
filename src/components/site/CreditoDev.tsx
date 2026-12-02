import { DESENVOLVEDOR } from "@/lib/creditos";

/* "Site desenvolvido por Wellington Pereira Luiz", com link para o portfólio dele. */
export function CreditoDev({ className = "desenvolvedor" }: { className?: string }) {
  return (
    <p className={className}>
      Site desenvolvido por <a href={DESENVOLVEDOR.url} target="_blank" rel="noopener">{DESENVOLVEDOR.nome}</a>
    </p>
  );
}
