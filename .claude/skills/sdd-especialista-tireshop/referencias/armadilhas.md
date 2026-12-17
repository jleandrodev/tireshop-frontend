# Armadilhas conhecidas

Coisas que já quebraram neste repositório. Ao descobrir uma nova que custou tempo, acrescente aqui.

## Specs e CI

- `tests/infra/specs.spec.ts` reprova task aberta. Durante o desenvolvimento de um módulo ele fica
  vermelho, e isso é esperado: o PR só abre com todas as tasks `[x]`. Não afrouxe o teste.
- Todo módulo em `specs/` precisa estar no comentário `ordem-de-execucao` de `specs/roadmap.md`.
- Item da seção "Pendências" de um `tasks.md` começa com destino: `[task T-xxxx]`, `[cliente Dn]` (o `Dn`
  tem de existir na seção 10 de `docs/prd.md`) ou `[encerrada: motivo]`. Sem isso o CI reprova.
- O CodeQL reprova teste que limpa HTML com regex (ex.: remover `<script>` com `replace`). Recorte o
  trecho visível ou use um parser.
- O job `Qualidade` inclui `format:check`. Rode-o antes do push, inclusive sobre arquivos de teste.
- `comprar-card` no job "E2E backend externo" já falhou de forma intermitente. Reexecute uma vez antes de investigar.
- Dois módulos em paralelo quase sempre conflitam em `specs/roadmap.md` e `docs/pendencias.md`. No rebase, mantenha as entradas dos dois.

## Testes locais

- A suíte e2e inteira pode dar timeout com a máquina carregada, em testes sem relação com a mudança.
  Rode de novo o arquivo isolado antes de concluir que é regressão.
- Texto em maiúsculas por `text-transform` volta em maiúsculas em algumas leituras do Playwright.
  Para conferir o conteúdo, leia o texto do DOM.

- Fábrica de teste de outro contexto só pode ser importada se o `index.ts` dele a exporta; o lint barra o
  caminho interno. `umDinheiro`, por exemplo, não é exportada: faça um helper local com `Dinheiro.deCentavos`.

## Aplicação

- O CSS é carregado por página. Estilo que mora na folha de uma tela não existe nas outras: a paginação
  saiu sem estilo no blog por estar só na folha da listagem. Componente compartilhado, estilo compartilhado.
- `error.vue` substitui o `app.vue`. O que só existe no `app.vue` (o sprite de ícones, por exemplo) some nas páginas de erro.
- No servidor, a base relativa `/api/mock` precisa ser resolvida internamente. Teste na imagem de produção se mexer no cliente HTTP.
- `mocks/fixtures/` é comparado byte a byte com `docs/api/examples/`. Edite a origem e rode `bin/pnpm mocks:sincronizar`.
- Os blocos de texto da API não têm tabela. Conteúdo real com tabela perde a tabela.
- Formulário com campo isca (honeypot) tem exceção registrada em `tests/e2e/_invariantes.ts`. Exceção nova em invariante precisa de justificativa na spec.

## Arquivos

- Os `docs/documentacao-backend-tireshop*.zip` ficam fora do git. Nunca use `git add -A` aqui: adicione por caminho.
