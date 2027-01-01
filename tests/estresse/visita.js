// Teste de carga (k6): N pessoas visitando o site ao mesmo tempo.
//
// Cada "pessoa virtual" faz o que um visitante de verdade faz:
//   1. abre a página inicial (HTML)
//   2. na primeira visita baixa o JavaScript, o CSS e as artes que a página usa
//      (nas seguintes o navegador já tem em cache, então só o HTML)
//   3. lê o conteúdo do site no Firestore (o mesmo documento que o site escuta)
//   4. "olha" a página por alguns segundos e vai pro portfólio, e depois pra agenda
//
// Uso: k6 run -e PESSOAS=100 -e DURACAO=40s tests/estresse/visita.js
// Rodado pelo workflow .github/workflows/estresse.yml (só manual).
import http from "k6/http";
import { check, sleep } from "k6";
import { Trend, Rate, Counter } from "k6/metrics";

const SITE = __ENV.SITE || "https://brupater.com";
const FIRESTORE =
  "https://firestore.googleapis.com/v1/projects/brupater-site/databases/(default)/documents/conteudo/site?key=AIzaSyC9Rjwqktm7ST5R9bGCC0DhqZ14777RiB4";
const PESSOAS = Number(__ENV.PESSOAS || 20);
const DURACAO = __ENV.DURACAO || "40s";

const tempoPagina = new Trend("tempo_pagina_html", true);
const tempoBanco = new Trend("tempo_banco", true);
const tempoArquivos = new Trend("tempo_arquivos", true);
const falhaBanco = new Rate("falha_banco");
const falhaPagina = new Rate("falha_pagina");
const bloqueios = new Counter("respostas_429_ou_403");

export const options = {
  scenarios: {
    visitas: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        { duration: "10s", target: PESSOAS }, // todo mundo chegando em 10 s
        { duration: DURACAO, target: PESSOAS }, // todo mundo navegando junto
        { duration: "5s", target: 0 },
      ],
      gracefulRampDown: "10s",
    },
  },
  thresholds: {
    // se mais da metade das páginas falhar, para o teste: o site já caiu, não adianta insistir
    falha_pagina: [{ threshold: "rate<0.5", abortOnFail: true, delayAbortEval: "15s" }],
  },
  summaryTrendStats: ["avg", "med", "p(90)", "p(95)", "max", "count"],
  insecureSkipTLSVerify: false,
  discardResponseBodies: false,
};

let arquivos = null; // por pessoa virtual: o que a página inicial pede

function anotar(res, tipo) {
  if (res.status === 429 || res.status === 403) bloqueios.add(1);
  if (tipo === "pagina") {
    tempoPagina.add(res.timings.duration);
    falhaPagina.add(res.status !== 200);
  }
}

function pagina(caminho) {
  const r = http.get(SITE + caminho, { tags: { tipo: "pagina", nome: caminho } });
  anotar(r, "pagina");
  check(r, { [`${caminho} abriu (200)`]: (x) => x.status === 200 });
  return r;
}

export default function visita() {
  const inicio = pagina("/");

  if (arquivos === null && inicio.status === 200) {
    const html = String(inicio.body || "");
    const estaticos = Array.from(new Set(html.match(/\/_next\/static\/[^"']+\.(?:js|css)/g) || []));
    const artes = Array.from(new Set(html.match(/assets\/obras\/[a-z0-9-]+-g\.webp/g) || [])).slice(0, 8);
    arquivos = estaticos.map((u) => SITE + u).concat(artes.map((u) => SITE + "/" + u));
    const lote = http.batch(arquivos.map((u) => ["GET", u, null, { tags: { tipo: "arquivo" } }]));
    lote.forEach((r) => {
      anotar(r, "arquivo");
      tempoArquivos.add(r.timings.duration);
    });
    check(lote, { "arquivos da página (200)": (l) => l.every((r) => r.status === 200) });
  }

  const banco = http.get(FIRESTORE, { tags: { tipo: "banco" } });
  anotar(banco, "banco");
  tempoBanco.add(banco.timings.duration);
  falhaBanco.add(banco.status !== 200);
  check(banco, { "conteúdo do banco (200)": (r) => r.status === 200 });

  sleep(2 + Math.random() * 3);
  pagina("/portfolio");
  sleep(2 + Math.random() * 3);
  pagina("/agenda");
  sleep(1 + Math.random() * 2);
}

export function handleSummary(dados) {
  const m = dados.metrics;
  const v = (nome, campo) => (m[nome] && m[nome].values[campo] !== undefined ? m[nome].values[campo] : null);
  const resumo = {
    pessoas: PESSOAS,
    requisicoes: v("http_reqs", "count"),
    por_segundo: v("http_reqs", "rate"),
    pagina_med_ms: v("tempo_pagina_html", "med"),
    pagina_p95_ms: v("tempo_pagina_html", "p(95)"),
    pagina_max_ms: v("tempo_pagina_html", "max"),
    banco_med_ms: v("tempo_banco", "med"),
    banco_p95_ms: v("tempo_banco", "p(95)"),
    arquivos_p95_ms: v("tempo_arquivos", "p(95)"),
    falha_pagina: v("falha_pagina", "rate"),
    falha_banco: v("falha_banco", "rate"),
    bloqueios_429_403: v("respostas_429_ou_403", "count") || 0,
    leituras_banco: v("tempo_banco", "count"),
    dados_recebidos_mb: v("data_received", "count") !== null ? v("data_received", "count") / 1e6 : null,
  };
  return {
    stdout: "RESUMO " + JSON.stringify(resumo) + "\n",
    "resumo.json": JSON.stringify(resumo),
  };
}
