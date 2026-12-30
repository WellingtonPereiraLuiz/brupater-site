# Segurança do banco de dados e do painel

Levantamento de tudo o que a Bru pode mudar pelo painel, de onde cada dado vai parar e como ele é protegido.
A Bru só usa o painel (`/admin`). Ela **não** tem acesso ao console do Firebase. Quem administra o Firebase é o Wellington.

## O que o painel deixa mudar

| Aba do painel | O que ela muda | Tipo de dado |
| --- | --- | --- |
| Agenda e vagas | sessões (abertura, vagas, ocupadas), eventos do calendário, fila de encomendas, avisos | texto, número, data |
| Preços e pacotes | enquadramentos, acabamentos, fundos, descontos, pacotes, cenário e capa, tabela de preços, regras | texto, número, **imagem** |
| Minhas artes | todas as artes do portfólio (envio de várias de uma vez), título, categoria, destaque, foco, versão de celular | **imagem**, texto |
| Projetos | capa, textos e imagens de cada coleção | **imagem**, texto |
| Textos e imagens | topo de cada página, faixas em tela cheia, páginas de aviso | **imagem**, texto |
| Sobre mim e contato | nome, foto, retrato, WhatsApp, Instagram, trilha sonora, ficha | **imagem**, texto, link |
| Links | botões de links da página inicial | link, ícone (lista fixa) |
| Perguntas | perguntas e respostas | texto |
| Cores e visual | cores, fontes (lista fixa), efeitos, tema | cor `#RRGGBB`, nome de fonte |
| Backup | baixar cópia, restaurar de arquivo, versões anteriores, voltar ao original | o conteúdo inteiro |
| Minha conta | trocar a própria senha (pede a senha atual antes; mínimo de 12 caracteres) | senha (fica só no Firebase Authentication) |

Todo o conteúdo fica num documento só: `conteudo/site` (limite do Firestore: 1 MiB; o painel para em 900 KB).
Imagens não vão para o banco: ficam no Firebase Storage (`imagens/<ano>/<nome>.webp`), e o banco guarda só o endereço de cada uma.

## Camadas de proteção

| Camada | O que garante | Onde | Estado |
| --- | --- | --- | --- |
| Quem grava | Só contas em `admins/{uid}` gravam. Visitante só lê. | `firestore.rules` | pronto |
| Carimbo | Quem salvou e quando vêm do servidor; o navegador não inventa. | `firestore.rules` | pronto |
| O que é gravado | Só as seções do site, cada uma com o tipo certo; listas com tamanho máximo (1000 artes, 100 projetos, 50 links, 100 perguntas). | `firestore.rules` | pronto |
| Histórico | Cada gravação guarda a versão anterior em `historico/`. O site não consegue alterar nem apagar o histórico. | `firestore.rules` | pronto |
| Como é mostrado | Texto sempre escapado; links só `https`, âncora ou caminho do site (bloqueia `javascript:` e `//outro-site`); trilha só YouTube, Spotify e SoundCloud; cor só `#RRGGBB`; fonte só nome simples; foco só `X% Y%`. | `src/lib/util.ts`, `src/lib/tema.ts`, `src/lib/musica.ts` | pronto |
| Imagem enviada | O painel redesenha a imagem antes de enviar: reduz o tamanho e **apaga os dados escondidos da foto (como a localização GPS do celular)**. | `processarImagem()` em `motor.ts` | pronto |
| Onde as imagens ficam | Firebase Storage. Só admins enviam e apagam; só imagem webp, jpeg ou png, até 3 MB; arquivo enviado não pode ser sobrescrito; cache de 1 ano no navegador. | `storage.rules`, `src/lib/firebase/imagens.ts` | pronto |
| Conta | Configurações do console (lista abaixo). | console do Firebase | a fazer |
| Custo | Alerta de orçamento no Google Cloud. | console | a fazer |
| Backup mensal | Cópia automática dos textos e das imagens. | GitHub Actions | a fazer |

Testes: `npm run test:regras` (26 testes no emulador: 17 do Firestore e 9 do Storage, incluindo campo estranho, lista grande demais, arquivo que não é imagem, imagem grande demais e conta que não é admin).

Publicar as regras na nuvem (depois de cada mudança nelas): `npx firebase deploy --only firestore:rules,storage`.

## Imagens: por que o Firebase Storage

Escolhido em dez/2026, no lugar de uma pasta na Hostinger. O envio de arquivos é uma das portas mais atacadas na web: no Storage, quem protege a porta é o Google, com regras testáveis no emulador, em vez de um script PHP próprio. O custo fica na faixa grátis no uso normal (5 GB guardados e 100 GB de transferência por mês). Exige o plano Blaze; há alerta de orçamento de R$ 10.

## Checklist do console do Firebase (Wellington)

- Authentication → Configurações → **desligar a criação de contas** pelo site (só o Wellington cria contas, pelo console).
- Authentication → Configurações → **proteção contra enumeração de e-mail** ligada.
- Authentication → Configurações → **Política de senha**: modo **Require enforcement**, mínimo de 12 caracteres. Vale também quando a Bru troca a senha pelo painel.
- Authentication → Configurações → Ações do usuário: **desligar "Ativar exclusão"** (ninguém apaga a própria conta pelo site).
- Senha provisória da Bru com 12+ caracteres, passada por um canal diferente do e-mail; ela troca na aba "Minha conta". Esqueceu: o Wellington redefine pelo console (não há "Esqueci a senha" no site).
- Verificação em duas etapas na conta Google do Wellington.
- Domínios autorizados: só o domínio do site (tirar os que não forem usados).
- `admins/{uid}`: só os UIDs da Bru e do Wellington, criados pelo console.
- Alerta de orçamento (se usar o plano Blaze).
- IAM: a conta `service-92658670453@gcp-sa-firebasestorage.iam.gserviceaccount.com` precisa do papel **Firebase Rules Firestore Service Agent**. Sem ele, as regras do Storage não conseguem consultar `admins` e **todo envio de imagem é recusado** ("não tem permissão"), até para admins. O `firebase deploy --non-interactive` não concede esse papel sozinho. Concedido em 30/12/2026.

## Publicar as regras

O workflow `.github/workflows/regras-firebase.yml` testa as regras no emulador e publica no Firebase quando `firestore.rules` ou `storage.rules` mudam na `main` (ou pelo botão "Run workflow"). Não há chave guardada: o GitHub entra pelo Workload Identity Federation (pool `github`, provedor `brupater-site`, aceito só para este repositório na `main`) como a conta `publicar-regras@brupater-site.iam.gserviceaccount.com`, que só tem os papéis Firebase Rules Admin, Firebase Viewer e Service Usage Consumer. Para cortar esse acesso: IAM → Workload Identity Federation → desativar o provedor `brupater-site`.

## Pontos de atenção

- **Fila de encomendas é pública.** O campo "nome" de cada item da fila aparece para qualquer visitante. Use apelido ou iniciais, ou peça autorização do cliente (LGPD).
- **Histórico cresce sem parar.** Cada "Salvar" guarda uma cópia. O backup mensal deve apagar as cópias com mais de 90 dias.
- **Imagens órfãs.** Ao remover uma arte, o arquivo continua guardado. O backup mensal deve listar e limpar os arquivos que nenhum conteúdo usa.
- **Restaurar de arquivo** passa pelas mesmas regras: um arquivo com formato estranho é recusado ao salvar.
