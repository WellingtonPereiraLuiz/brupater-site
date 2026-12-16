# Brupater: validação antes do lançamento

## Constatações no código
- O build de produção da main não aponta para projeto Firebase ativo: dev, staging e prod ainda não estão preenchidos. O modo de demonstração anterior tinha login embutido e só gravava neste navegador; isso não concedia acesso a dados em nuvem.
- Dados de arte eram interpolados como HTML no carrossel. A branch cria elementos DOM e aceita dimensões apenas numéricas. Isso é uma correção de implementação, não evidência de incidente ou de exploração.
- A branch desativa a edição e remove o login de demonstração sem Firebase. O botão de baixar cópia local permite recuperar edições no mesmo endereço, navegador e perfil, sem publicar ou modificar nada.
- Firestore valida permissões, carimbos, tipos e chaves no primeiro nível; não valida cada elemento interno das listas. Histórico aceita somente cópia do conteúdo existente, vinculada ao admin e à hora do servidor.
- Firebase Hosting recebe nosniff, referrer policy e SAMEORIGIN. Não são cabeçalhos do GitHub Pages. CSP precisa ser ensaiada com o host e os recursos reais, inclusive scripts inline, fontes, imagens e players.

## Evidência obtida localmente
- npm ci; npx tsc --noEmit; npm run lint; npm run test:formato; NEXT_PUBLIC_BASE_PATH=/brupater-site npm run build:estatico: OK.
- npm run test:regras: 13/13 no projeto demo-brupater, sem conexão a produção. Inclui leitura pública, negativa de escrita por visitante e por usuário fora da lista de admins, gravação do admin com histórico e negativa de campos e tipos incompatíveis.
- npm audit --omit=dev: 4 entradas altas relacionadas à mesma árvore grpc/Firestore e 1 moderada de semver. O dry-run compatível não aplicou atualização. Rever alcance em cada destino e testar atualização separadamente antes do aceite. Não confundir presença no lockfile com alcance em um build puramente estático.
- Produção não foi alterada nesta etapa. Testes do navegador e do Firebase real devem constar no registro de staging, e não podem ser substituídos pelo build ou pelo emulador.

## Aceite de staging e reversão
1. Manter staging separado, com dados de teste e sem dados pessoais. Configurar Auth, regras, domínio autorizado e dois perfis: admin nominal e usuário não admin. Manter janela anônima para visita pública.
2. Se houver edição anterior local, fazer download antes da mudança, no endereço/perfil originais. Importar primeiro em staging, conferindo fotos, agenda, preços, menu e mobile. Migrar imagens incorporadas para hospedagem aprovada; guardar o original.
3. Testar login e recuperação de senha só com contas de teste, salvar uma alteração legítima com admin e verificar a mesma publicação em outra sessão anônima. Confirmar que perfil não admin não publica, histórico aparece e restauração recupera o valor anterior. Validar em Chromium e em Safari/iPhone ou WebKit, com data, URL, SHA e evidência, sem expor credenciais.
4. Validar no host escolhido as respostas, cabeçalhos, rotas públicas, prévia do painel no mesmo domínio, imagens e players. Verificar alertas com teste controlado e documentar quem recebe, antes de liberar em produção.
5. Antes de publicar: guardar build anterior e exportar dados atuais; registrar como reverter release e regras sem reabrir edição insegura. Se salvar/leitura falhar, suspender edição, manter versão pública segura e restaurar somente após checar o ponto de backup. Um segundo revisor deve conferir evidências e autorizar lançamento. Não mesclar na main para experimentar: ela aciona a prévia pública.
