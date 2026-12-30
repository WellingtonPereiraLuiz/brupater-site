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

Todo o conteúdo fica num documento só: `conteudo/site` (limite do Firestore: 1 MiB; o painel para em 900 KB).
Imagens não vão para o banco: o banco guarda só o endereço de cada uma (ver "Imagens", abaixo).

## Camadas de proteção

| Camada | O que garante | Onde | Estado |
| --- | --- | --- | --- |
| Quem grava | Só contas em `admins/{uid}` gravam. Visitante só lê. | `firestore.rules` | pronto |
| Carimbo | Quem salvou e quando vêm do servidor; o navegador não inventa. | `firestore.rules` | pronto |
| O que é gravado | Só as seções do site, cada uma com o tipo certo; listas com tamanho máximo (1000 artes, 100 projetos, 50 links, 100 perguntas). | `firestore.rules` | pronto |
| Histórico | Cada gravação guarda a versão anterior em `historico/`. O site não consegue alterar nem apagar o histórico. | `firestore.rules` | pronto |
| Como é mostrado | Texto sempre escapado; links só `https`, âncora ou caminho do site (bloqueia `javascript:` e `//outro-site`); trilha só YouTube, Spotify e SoundCloud; cor só `#RRGGBB`; fonte só nome simples; foco só `X% Y%`. | `src/lib/util.ts`, `src/lib/tema.ts`, `src/lib/musica.ts` | pronto |
| Imagem enviada | O painel redesenha a imagem antes de enviar: reduz o tamanho e **apaga os dados escondidos da foto (como a localização GPS do celular)**. | `processarImagem()` em `motor.ts` | pronto |
| Onde as imagens ficam | Precisa de um lugar próprio para guardar arquivos. | — | **a decidir** |
| Conta | Configurações do console (lista abaixo). | console do Firebase | a fazer |
| Custo | Alerta de orçamento no Google Cloud. | console | a fazer |
| Backup mensal | Cópia automática dos textos e das imagens. | GitHub Actions | a fazer |

Testes: `npm run test:regras` (17 testes no emulador, incluindo campo estranho, tipo errado e lista grande demais).

## Imagens: as duas opções

| | Firebase Storage | Pasta na Hostinger |
| --- | --- | --- |
| Plano do Firebase | Blaze (cartão cadastrado; uso pequeno continua grátis) | Spark (sem cartão, sem cobrança possível) |
| Segurança do envio | Regras do próprio Firebase, testáveis no emulador | Script PHP próprio: precisa checar o login, o tipo e o tamanho do arquivo, e impedir que um arquivo enviado rode como código |
| Custo se alguém abusar | Cobrado em dólar, sem teto (o alerta só avisa) | Sem custo extra; o plano tem banda ilimitada |
| Trabalho para manter | Pouco | Mais (código PHP e atualizações) |

## Checklist do console do Firebase (Wellington)

- Authentication → Configurações → **desligar a criação de contas** pelo site (só o Wellington cria contas, pelo console).
- Authentication → Configurações → **proteção contra enumeração de e-mail** ligada.
- Senha da Bru com 12+ caracteres; verificação em duas etapas na conta Google do Wellington.
- Domínios autorizados: só o domínio do site (tirar os que não forem usados).
- `admins/{uid}`: só os UIDs da Bru e do Wellington, criados pelo console.
- Alerta de orçamento (se usar o plano Blaze).

## Pontos de atenção

- **Fila de encomendas é pública.** O campo "nome" de cada item da fila aparece para qualquer visitante. Use apelido ou iniciais, ou peça autorização do cliente (LGPD).
- **Histórico cresce sem parar.** Cada "Salvar" guarda uma cópia. O backup mensal deve apagar as cópias com mais de 90 dias.
- **Imagens órfãs.** Ao remover uma arte, o arquivo continua guardado. O backup mensal deve listar e limpar os arquivos que nenhum conteúdo usa.
- **Restaurar de arquivo** passa pelas mesmas regras: um arquivo com formato estranho é recusado ao salvar.
