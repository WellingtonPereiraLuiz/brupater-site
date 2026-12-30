# Site da Brunna Paternostro (@_.brupater)

Portfólio, agenda e calculadora de encomendas da artista Brunna Paternostro
(Illustrator & Graphic Design), com painel de edição.
Feito em **Next.js 16 + TypeScript**. Desenvolvido por [Wellington Pereira Luiz](https://wellingtonpereiraluiz.github.io/portfolio/).

- **Site no ar (prévia):** https://wellingtonpereiraluiz.github.io/brupater-site/
- **Painel:** https://wellingtonpereiraluiz.github.io/brupater-site/admin
- **Apresentação para a Bru:** https://wellingtonpereiraluiz.github.io/brupater-site/apresentacao
- **Repositório:** https://github.com/WellingtonPereiraLuiz/brupater-site

> A versão antiga (HTML puro, GitHub Pages) está no histórico do Git, no commit `b90c44a`.

## Rodar no computador

Precisa do Node.js 20.9 ou mais novo.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Site em modo de desenvolvimento |
| `npm run build` | Gera o site com servidor (Firebase App Hosting, Node.js) |
| `npm run build:estatico` | Gera arquivos prontos em `out/` (Firebase Hosting grátis) |
| `npm run start` | Roda o site gerado pelo `build` |
| `npm run lint` / `npm run typecheck` | Verificações de código |
| `npm run verificar` | Lint + tipos + build (rodar antes de cada push) |
| `npm run test:formato` | Confere se o conteúdo padrão pode ir para o Firestore |
| `npm run emuladores` / `npm run test:regras` | Firebase local (exige Java) e testes das regras de segurança |
| `npm run monitorar` | Confere se o site e o banco estão no ar (o mesmo que roda a cada 15 min no GitHub; ver `docs/monitoramento/guia.md`) |

## Páginas (endereços)

| Página | Endereço | Arquivo |
| --- | --- | --- |
| Início | `/` | `src/app/(site)/page.tsx` |
| Portfólio | `/portfolio` | `src/app/(site)/portfolio/page.tsx` |
| Agenda | `/agenda` | `src/app/(site)/agenda/page.tsx` |
| Encomendas | `/encomendas` | `src/app/(site)/encomendas/page.tsx` |
| Projeto | `/projeto?p=<id>` | `src/app/(site)/projeto/page.tsx` |
| Painel | `/admin` | `src/app/admin/page.tsx` |
| Apresentação | `/apresentacao` | `src/app/apresentacao/page.tsx` |
| Avisos | `/erro`, `/manutencao` e qualquer endereço inexistente (404) | `src/app/erro`, `src/app/manutencao`, `src/app/not-found.tsx`, `src/app/error.tsx` |

Os endereços antigos (`/portfolio.html` etc.) redirecionam para os novos no modo com servidor.

## Estrutura

```
src/
  app/                    rotas (App Router)
    layout.tsx            raiz: aplica cores/fontes do painel antes da página aparecer
    (site)/layout.tsx     páginas públicas: barra, rodapé, WhatsApp, lightbox, cortina e o player de música
  components/
    site/                 peças comuns (Nav, Rodape, Musica, Cortina, Cinema, Cabecalho...)
    paginas/              conteúdo de cada página pública
    painel/               painel da Bru (Painel.tsx + motor.ts)
    apresentacao/         página de apresentação
    site/CreditoDev.tsx   "Site desenvolvido por..." (usado em todas as páginas)
  lib/
    conteudo/tipos.ts     FORMATO do conteúdo (é o formato do banco de dados)
    conteudo/padrao.ts    PADRAO: todo o conteúdo editável (textos, preços, agenda, galeria, cores)
    loja.ts               ONDE o conteúdo fica salvo (Firestore, ou o navegador no modo local) + migrações
    firebase/             conexão com o Firebase (projetos.ts = chaves de cada ambiente, auth.ts = login)
    acessoPainel.ts       usuário e senha do painel no modo local
    creditos.ts           nome e link de quem desenvolveu o site
    useSite.ts            entrega o conteúdo aos componentes (e redesenha quando o painel salva)
    tema.ts               cores, fontes e tema claro/escuro
    util.ts               img() (de onde vêm as imagens), links seguros, brl()
  styles/                 CSS do site (tokens, base, site, admin, apresentação)
public/assets/            imagens (.webp); portfólio em public/assets/obras/
docs/adr/                 decisões de arquitetura
docs/firestore/           guia e manual do banco de dados (Firebase)
```

## Regras

- **Todo conteúdo que a Bru pode mudar mora em `PADRAO`** (`src/lib/conteudo/padrao.ts`), nunca solto nos componentes.
- **Banco de dados:** só `src/lib/loja.ts` (e `useSite.ts`) precisam mudar. O formato é o tipo `Site`.
- **Imagens:** sempre passar pelo `img()` (`src/lib/util.ts`). Ele decide de onde a imagem vem
  (`NEXT_PUBLIC_IMAGENS_URL`). Quando as imagens forem para o Firebase, as URLs mudam num lugar só.
- **Links entre páginas:** usar `LinkSite` (troca de página sem recarregar, e a música continua).
- **Nunca** escrever "protótipo" no site. Rodapé sempre com "Site desenvolvido por Wellington Pereira Luiz" (componente `CreditoDev`; o nome e o link ficam em `src/lib/creditos.ts`).
- Nada de senhas, tokens ou chaves privadas no código. Variáveis públicas em `.env.local` (ver `.env.example`).
- Commits em inglês, no padrão Conventional Commits.

## Publicar

### Firebase Hosting (grátis, plano Spark) — modo estático

```bash
npm run build:estatico
firebase deploy --only hosting      # usa o firebase.json (pasta out/)
```

### Firebase App Hosting (com servidor) — exige plano Blaze

Conectar o repositório pelo console do Firebase (App Hosting). Cada push na branch escolhida publica sozinho.

### GitHub Pages (prévia) — automático

Cada push na `main` publica uma prévia em **https://wellingtonpereiraluiz.github.io/brupater-site/**
(workflow `.github/workflows/pages.yml`). É o modo estático numa subpasta (`NEXT_PUBLIC_BASE_PATH=/brupater-site`).
Por isso, links internos usam `LinkSite` ou `rota()` e imagens usam `img()`: nunca escrever `"/assets/..."` direto no código.

Testar a prévia no computador:

```bash
NEXT_PUBLIC_BASE_PATH=/brupater-site npm run build:estatico   # no Windows (PowerShell): $env:NEXT_PUBLIC_BASE_PATH="/brupater-site"; npm run build:estatico
```

## Painel: modo local e modo Firebase

O código do banco (Firestore + login do Firebase) já está pronto, mas os projetos Firebase ainda **não foram criados**:
as chaves em `src/lib/firebase/projetos.ts` estão vazias. Enquanto for assim, o site roda no **modo local**, sozinho:

| | Modo local (hoje) | Modo Firebase |
| --- | --- | --- |
| Quando | `firebaseConfig` vazio em `projetos.ts` | `firebaseConfig` preenchido |
| Login do painel | usuário `brunna` e senha `brupater` (`src/lib/acessoPainel.ts`) | e-mail e senha (Firebase Authentication) |
| Onde salva | só no navegador de quem editou (localStorage) | Firestore, vale para todos os visitantes |

Para ligar o banco, siga `docs/firestore/MANUAL.md` (criar os projetos, colar o `firebaseConfig` e cadastrar as contas). Não precisa mudar mais nada no código.

## Limitações conhecidas (fase atual)

- No modo local, o que a Bru salva no painel fica **no navegador dela**. Vale para todos quando o banco (Firebase) for ligado.
- No modo local, o usuário e a senha do painel ficam no código (não protegem nada de quem visita, porque o que se salva fica só no navegador de quem editou).
- O painel (`motor.ts`) monta os formulários em texto, como no site antigo. Virar componentes React é melhoria futura (ver `docs/adr/0001-stack-nextjs.md`).
