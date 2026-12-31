# Testes de carga, segurança e custo — 31/12/2026

Resumo: o site aguenta **200 pessoas ao mesmo tempo** vindas de um mesmo lugar sem perder velocidade, e o banco (Firestore) aguentou **10 mil pessoas ao mesmo tempo** sem uma falha. O que freia o pico é a **proteção anti-ataque da CDN da Hostinger**, não o servidor. Dentro do uso normal, o Firebase custa **R$ 0**.

## Carga (k6, `.github/workflows/estresse.yml`)

Cada pessoa virtual abre a página inicial (com JS, CSS e artes na primeira vez), lê o conteúdo no Firestore, vai ao portfólio e à agenda, com pausas de 2 a 5 s.

| Pessoas ao mesmo tempo | Origem | Req/s | Página (mediana / p95) | Banco p95 | Falhas | Observação |
|---|---|---|---|---|---|---|
| 20 | 1 máquina | 13 | 167 / 285 ms | 1,04 s | 0% | — |
| 50 | 1 máquina | 31 | 167 / 325 ms | 1,03 s | 0% | — |
| 100 | 1 máquina | 62 | 167 / 365 ms | 1,01 s | 0% | — |
| 200 | 1 máquina | 124 | 206 / 370 ms | 1,01 s | 0% | — |
| 1.000 | 1 máquina | ~1.300 | — | 1,01 s | 64% das páginas | A CDN bloqueou o IP (403/429) com ~800 pessoas; banco 0% de falha |
| 10.000 | 10 máquinas × 1.000 | ~7.300 | — | 0,8–1,5 s | 77–100% das páginas | CDN ativou a verificação de navegador para todos; banco 0% de falha (15 mil leituras) |

Durante o pico, um visitante de fora (outro IP) recebeu a página em só 11 de 38 tentativas, e a verificação "Checking your browser" continuou depois do teste (proteção automática da Hostinger). **Não repetir o pico de 10 mil em produção.**

Leitura realista: 10 mil pessoas no mesmo minuto é um post viralizando muito; um post normal da Bru espalha as visitas ao longo de horas.

## Testes "que ninguém pensa"

| Teste | Resultado |
|---|---|
| Rolagem no celular (CPU 4× mais lenta) | Corrigido: layout 275 → 5 ms e pintura 340 → 15 ms na página inicial (PR #16) |
| Banco bloqueado (antivírus, rede de empresa) | O site abre com o conteúdo padrão/cache, 33 imagens, sem erro |
| Internet 3G lenta | Primeira imagem em ~2 s (a cortina cobre o resto); página inicial 2,4 MB → 1,4 MB após PR #18 |
| Virada do ano na agenda (23h59 de 31/12 → 00h00 de 01/01, horários de SP e RO) | Calendário passa de dezembro/2026 para janeiro/2027 e marca o dia certo |
| 30 senhas erradas seguidas no login | A partir da 11ª o Firebase bloqueia (TOO_MANY_ATTEMPTS) |
| Criar conta pelo site | Recusado (ADMIN_ONLY_OPERATION): só o Wellington cria contas |
| Enviar imagem sem ser admin / com admin | Recusado / aceito, e a imagem fica pública (teste real com usuário temporário, apagado depois) |
| Documento do conteúdo no limite das regras (1.000 artes + 100 projetos com 20 artes) | 914 KiB = 89% do limite de 1 MiB do Firestore → teto de 300 artes e 30 projetos no contrato |
| Duas pessoas salvando ao mesmo tempo | Tratado no código (transação + aviso "Outra pessoa salvou"); conferido lendo o código, não rodado |

## Custo do Firebase e teto

Tamanho real das imagens enviadas pelo painel (32 artes da Bru, webp 82%): **123 KB** em média (1.200 px) e **207 KB** nas "grandes" (1.800 px).

| Recurso | Grátis | Acima | O que gasta |
|---|---|---|---|
| Imagens guardadas | 5 GB | US$ 0,02/GB/mês | ~40 mil imagens |
| Download das imagens | 100 GB/mês | US$ 0,12/GB | ~1,8 MB por visita se todas as artes vierem do painel |
| Leituras do banco | 50 mil/dia | US$ 0,03 por 100 mil | 1 por visita |
| Saída de dados do banco | 10 GiB/mês | US$ 0,12/GB | ~20–50 KB por visita |

- Até ~**50 mil visitas por mês**, tudo dentro do grátis: R$ 0.
- A metade da mensalidade (R$ 62,50) só seria consumida por volta de **110 mil visitas/mês** com todas as artes vindas do painel (~200 GB de download).
- Risco real: alguém baixando as imagens em massa (1 TB ≈ US$ 108). Defesa: alertas de orçamento (hoje R$ 10; sugerido somar R$ 30 e R$ 60) e acompanhar o uso.
- **Conferir**: a cota grátis do Storage vale para buckets em regiões dos EUA (us-east1, us-central1, us-west1). Confirmar a região do bucket `brupater-site.firebasestorage.app` no console (Storage → arquivos → localização).

Preços consultados em 31/12/2026 em firebase.google.com/pricing e cloud.google.com (Firestore e Cloud Storage). Dólar ~R$ 5,05.

## Pendências sugeridas

- Deploy durante uma visita: o envio apaga os arquivos JS antigos (`--delete`). Quem estiver com a página aberta no momento pode ver um erro ao navegar até recarregar. Correção possível: não apagar `_next/static` no envio. Não testado.
- Alertas de orçamento extras no Google Cloud (R$ 30 e R$ 60).
