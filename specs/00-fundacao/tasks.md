# Tasks 00 — Fundação

Spec: [spec.md](spec.md). Ciclo e portões: [../README.md](../README.md).

Tasks de infraestrutura: o "teste primeiro" é um teste de fumaça que falha (ver specs/README).

Ordem: de cima para baixo, **na ordem do arquivo** (a T-0012 vem logo depois da T-0002, de propósito:
o CI passa a ser testado assim que existe um executor de testes). Todo comando roda no contêiner:
`pnpm x` aqui quer dizer `bin/pnpm x` (ADR 0014).

**O CI cresce junto.** Cada task abaixo que cria uma verificação diz, em "Pronto quando", o que ela
acrescenta ao `ci.yml` e ao `tests/infra/ci.spec.ts`. A regra está em [../README.md](../README.md).

---

### [x] T-0000 · O ambiente roda em contêiner e o CI nasce com o que já dá para verificar · 2026-11-26

- **Requisito:** REQ-00-11, REQ-00-12
- **Camada:** infra
- **Teste primeiro:** `scripts/conferir-ambiente.sh` (roda na máquina, só com Docker)
  - a imagem de desenvolvimento constrói
  - o `.nvmrc` diz 22, e o `Dockerfile` e o `compose.yaml` usam a mesma versão
  - dentro da imagem, o Node é o do `.nvmrc` e o pnpm é o da versão fixada no `Dockerfile`
  - o Chromium do Playwright abre dentro do contêiner e tira uma captura
  - o contêiner escreve na pasta do projeto com o uid de quem chama
  - os verificadores das specs e do contrato passam no contêiner `handoff`
- **Pronto quando:** `sh scripts/conferir-ambiente.sh` termina com "ambiente ok"; `bin/pnpm` repassa qualquer comando ao contêiner; o `ci.yml` tem os jobs **Specs**, **Workflows** (actionlint), **Imagem dev** e o agregador **CI ok**; o `pr.yml` valida o título do PR; o `ruleset-main.json` exige `CI ok` e `Título do PR`.
- **Arquivos:** `.nvmrc`, `Dockerfile`, `compose.yaml`, `compose.discovery.yaml`, `bin/pnpm`, `.dockerignore`, `.gitignore`, `.editorconfig`, `.gitattributes`, `.devcontainer/devcontainer.json`, `scripts/conferir-ambiente.sh`, `scripts/aplicar-ruleset.sh`, `scripts/handoff/**`, `.github/workflows/ci.yml`, `.github/workflows/pr.yml`, `.github/ruleset-main.json`, `.github/dependabot.yml`, `.github/pull_request_template.md`
- **Fora do escopo:** qualquer coisa de Nuxt (T-0001); imagem de produção (T-1317); jobs de lint, teste, e2e e build (T-0012).
- **Depende de:** nada

### [x] T-0001 · O projeto Nuxt sobe e renderiza no servidor · 2026-11-27

- **Requisito:** REQ-00-01
- **Camada:** infra
- **Teste primeiro:** `tests/e2e/fumaca.spec.ts` (Playwright, com JavaScript desligado)
  - `GET /` responde 200
  - o HTML bruto contém "TireShop"
- **Pronto quando:** `bin/pnpm dev` sobe e responde em `http://localhost:3000`; o teste passa no contêiner; `package.json` fixa o Node do `.nvmrc` (`engines`) e o pnpm (`packageManager`) na versão do `Dockerfile`; `@playwright/test` está na versão exata do `ARG PLAYWRIGHT_VERSION`; o `pnpm-lock.yaml` está versionado; o Dependabot passa a cobrir o ecossistema `npm`.
- **Arquivos:** `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `nuxt.config.ts`, `tsconfig.json`, `app/app.vue`, `app/pages/index.vue`, `playwright.config.ts`, `.gitignore`, `.github/dependabot.yml`
- **Fora do escopo:** layout, CSS, layers; jobs de CI (T-0012).
- **Depende de:** T-0000

### [x] T-0002 · TypeScript estrito, ESLint e typecheck reprovam o que devem · 2026-11-27

- **Requisito:** REQ-00-02
- **Camada:** infra
- **Teste primeiro:** `tests/infra/qualidade.spec.ts` (Vitest chamando os binários)
  - `pnpm typecheck` falha com um arquivo de prova que usa `any` implícito
  - `pnpm lint` falha com um arquivo de prova que tem variável não usada
  - `pnpm format:check` falha com um arquivo de prova mal formatado
  - os três passam sem os arquivos de prova
- **Pronto quando:** scripts `lint`, `typecheck`, `format`, `format:check` e `test` existem; `strict` e `noUncheckedIndexedAccess` ligados; o Prettier segue o `.editorconfig`. Dependências novas: as do ESLint do Nuxt, `vitest` e `prettier`, em `devDependencies`.
- **Arquivos:** `eslint.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `.prettierrc`, `.prettierignore`, `package.json`, `tests/infra/`, `.gitignore`
- **Fora do escopo:** regras de arquitetura (T-0004).
- **Depende de:** T-0001

### [x] T-0012 · O CI roda qualidade, testes, e2e e build, e é conferido por teste · 2026-11-27

- **Requisito:** REQ-00-10
- **Camada:** infra
- **Teste primeiro:** `tests/infra/ci.spec.ts` (Vitest lendo os arquivos de `.github/`)
  - o `ci.yml` é YAML válido, roda em `pull_request` e em `push` na `main`, tem `concurrency` com cancelamento e `permissions: contents: read`
  - toda action (`uses:`) está fixada por SHA de 40 caracteres
  - os jobs que usam Node leem a versão do `.nvmrc`, usam o cache do pnpm e instalam com `--frozen-lockfile`
  - todo `pnpm <script>` chamado no workflow existe no `package.json`
  - existem os jobs **Qualidade** (`format:check`, `lint`, `typecheck`), **Testes** (`test`), **E2E** (`test:e2e`, dentro da imagem `dev` do projeto) e **Build** (`build`)
  - todo job está no `needs` do **CI ok**, e o **CI ok** tem `if: always()`
  - o `ruleset-main.json` exige `CI ok` e `Título do PR`, e só cita check que existe
  - `NODE_VERSION` do `Dockerfile` bate com o `.nvmrc` e com `engines.node`; `PNPM_VERSION` e `PLAYWRIGHT_VERSION` batem com `packageManager` e `@playwright/test` do `package.json`
- **Pronto quando:** o teste passa; o PR desta task mostra os quatro jobs novos verdes; o job E2E guarda o relatório do Playwright como artefato quando falha. Dependência nova: `yaml` (leitura do workflow no teste), em `devDependencies`.
- **Arquivos:** `.github/workflows/ci.yml`, `tests/infra/ci.spec.ts`, `package.json`, `pnpm-lock.yaml`, `playwright.config.ts`
- **Fora do escopo:** cobertura (T-0003), lint de marca (T-0006), contrato (T-0009), segurança (T-0011).
- **Depende de:** T-0002

### [x] T-0003 · Vitest roda testes de unidade sem carregar o Nuxt · 2026-11-27

- **Requisito:** REQ-00-02
- **Camada:** infra
- **Teste primeiro:** `layers/shared/domain/prova.spec.ts`
  - um teste trivial roda em ambiente `node` em menos de 1 s
  - `pnpm test:cobertura` gera relatório e aplica o limite de 90% em `**/domain/**` e `**/application/**`
- **Pronto quando:** dois projetos no Vitest (`unidade` em `node`, `nuxt` para componentes); scripts `test`, `test:watch`, `test:cobertura`. **CI:** o job Testes passa a rodar `test:cobertura` e a guardar `coverage/` como artefato; o caso entra no `ci.spec.ts`.
- **Arquivos:** `vitest.config.ts`, `package.json`, `pnpm-lock.yaml`, `layers/shared/domain/prova.ts`, `layers/shared/domain/prova.spec.ts`, `.nuxtrc`, `.github/workflows/ci.yml`, `tests/infra/ci.spec.ts`
- **Fora do escopo:** testes de componente reais.
- **Depende de:** T-0012

### [x] T-0004 · As layers existem e a regra de dependência é verificada · 2026-11-27

- **Requisito:** REQ-00-03
- **Camada:** infra
- **Teste primeiro:** `tests/infra/arquitetura.spec.ts`
  - reprova `domain/` importando `vue`, `#imports`, `zod` ou qualquer `adapters/`
  - reprova `application/` importando `adapters/` ou `ui/`
  - reprova `ui/` importando `adapters/`
  - reprova um contexto importando caminho interno de outro (só `layers/<ctx>/index.ts` é permitido)
  - reprova `$fetch`, `useFetch` e `fetch` fora de `adapters/http` e de `server/`
  - aprova a estrutura vazia criada nesta task
- **Pronto quando:** existem `layers/shared` e as sete layers de contexto com `nuxt.config.ts`, `index.ts` e as quatro pastas; `nuxt.config.ts` raiz estende todas; o teste passa. **CI:** sem job novo; a regra roda no `lint` (job Qualidade) e no `test` (job Testes).
- **Arquivos:** `layers/**` (`.gitkeep` nas pastas ainda vazias), `nuxt.config.ts`, `eslint.config.mjs`, `tests/infra/arquitetura.spec.ts`, `vitest.config.ts`
- **Fora do escopo:** qualquer código dentro das layers.
- **Depende de:** T-0003

### [x] T-0005 · O CSS e as fontes do protótipo carregam · 2026-11-27

- **Requisito:** REQ-00-04
- **Camada:** infra
- **Teste primeiro:** `tests/e2e/estilo.spec.ts`
  - o `body` usa a família de fonte do token e a fonte está carregada (`document.fonts`)
  - `--ts-brand` e `--ts-acao` existem em `:root`
  - um botão de prova com `ts-btn ts-btn--acao` tem a cor de fundo do token
- **Pronto quando:** as folhas globais entram pelo `nuxt.config.ts`; as de página ficam disponíveis para import por página; nenhuma classe foi renomeada. A cópia é feita de `/discovery`, com o `compose.discovery.yaml`, e os arquivos copiados ficam versionados (o CI não enxerga o repositório de discovery).
- **Arquivos:** `app/assets/css/**`, `public/fonts/**`, `nuxt.config.ts`, `tests/e2e/estilo.spec.ts`, `.prettierignore`
- **Fora do escopo:** componentes.
- **Depende de:** T-0001

### [x] T-0006 · O lint de marca reprova cor literal e verde fora de ação · 2026-11-27

- **Requisito:** REQ-00-05
- **Camada:** infra
- **Teste primeiro:** `scripts/lint-marca.spec.ts`
  - reprova `#ff0000`, `rgb(...)` e nome de cor fora de `tokens*.css`
  - reprova `var(--ts-acao)` em seletor que não é botão de ação
  - reprova amarelo como `color` sem o comentário `/* sobre preto */`
  - aprova o CSS vindo do protótipo, sem alteração
- **Pronto quando:** `pnpm lint:marca` existe e passa no CSS atual; cobre `.css` e blocos `<style>` de `.vue`. **CI:** `lint:marca` entra no job Qualidade; o caso entra no `ci.spec.ts`.
- **Arquivos:** `scripts/lint-marca.ts`, `scripts/lint-marca.spec.ts`, `package.json`, `.github/workflows/ci.yml`, `tests/infra/ci.spec.ts`, `vitest.config.ts`
- **Fora do escopo:** corrigir CSS (não deve ser preciso).
- **Depende de:** T-0005, T-0012

### [x] T-0007 · As imagens e os ícones do protótipo estão no projeto · 2026-11-27

- **Requisito:** REQ-00-06
- **Camada:** infra
- **Teste primeiro:** `tests/contract/ativos.spec.ts`
  - todo `src` de imagem citado em `docs/api/examples/**/*.json` existe em `public/`
  - o sprite de ícones contém os ícones usados (`i-whatsapp`, `i-shopping-cart`, `i-chevron-down`…)
- **Pronto quando:** `public/img` espelha `img/` do protótipo; componente `<Icone nome>` de `shared/ui` renderiza do sprite. A cópia é feita de `/discovery`, com o `compose.discovery.yaml`, e fica versionada.
- **Arquivos:** `public/img/**`, `app/assets/icons/**`, `layers/shared/ui/Icone.vue`, `layers/shared/ui/SpriteDeIcones.vue`, `layers/shared/ui/sprite.ts`, `layers/shared/ui/sprite.spec.ts`, `tests/contract/ativos.spec.ts`, `app/app.vue`, `layers/*/nuxt.config.ts`, `vitest.config.ts`, `eslint.config.mjs`
- **Fora do escopo:** otimização de imagem.
- **Depende de:** T-0004

### [x] T-0008 · O servidor de mocks serve fixtures, com atraso e falha simuláveis · 2026-11-27

- **Requisito:** REQ-00-07
- **Camada:** mock
- **Teste primeiro:** `server/api/mock/navegacao.get.spec.ts`
  - `GET /api/mock/navegacao` devolve o conteúdo de `mocks/fixtures/navegacao.json`
  - `?_falha=500` devolve `application/problem+json` com `status: 500`
  - `?_atraso=300` demora pelo menos 300 ms
  - com `NUXT_PUBLIC_API_BASE` externo, a rota responde 404 (mock desligado)
- **Pronto quando:** `mocks/fixtures` é cópia de `docs/api/examples` (script `pnpm mocks:sincronizar`); utilitário `responderFixture(evento, nome)` em `server/utils/`. **CI:** o job Qualidade roda `pnpm mocks:sincronizar --conferir`, que reprova se as duas pastas divergem; o caso entra no `ci.spec.ts`.
- **Arquivos:** `server/api/mock/navegacao.get.ts`, `server/api/mock/navegacao.get.spec.ts`, `server/utils/mock.ts`, `mocks/fixtures/**`, `scripts/sincronizar-mocks.ts`, `nuxt.config.ts` (runtimeConfig), `.github/workflows/ci.yml`, `tests/infra/ci.spec.ts`, `vitest.config.ts`, `.prettierignore`, `package.json`
- **Fora do escopo:** as outras rotas (cada módulo cria as suas).
- **Depende de:** T-0004

### [x] T-0009 · O teste de contrato valida toda fixture contra o OpenAPI · 2026-11-27

- **Requisito:** REQ-00-08
- **Camada:** infra
- **Teste primeiro:** `tests/contract/openapi.spec.ts`
  - cada `externalValue` citado no `openapi.yaml` existe e valida no schema da operação, em modo estrito
  - falha se uma operação com resposta 2xx em JSON não tem exemplo
  - falha se um arquivo de `mocks/fixtures` (fora de `_base`) não é citado
  - uma fixture adulterada no teste (campo obrigatório removido) é reprovada com o caminho do campo
- **Pronto quando:** o teste passa com as fixtures atuais; `pnpm test` o inclui; ele acusa tudo o que o `scripts/handoff/validar_contratos.py` acusava. **CI:** o contrato passa a rodar no job Testes, e o job Specs deixa de chamar o `validar_contratos.py` (o `conferir.sh` fica só com as specs).
- **Arquivos:** `tests/contract/openapi.spec.ts`, `tests/contract/_validador.ts`, `scripts/handoff/conferir.sh`, `package.json`
- **Fora do escopo:** schemas Zod (cada adaptador traz o seu, e o teste de contrato do adaptador é da task dele); apagar o `validar_contratos.py` (listar para o dev decidir).
- **Depende de:** T-0008

### [x] T-0010 · O Playwright aplica os invariantes comuns de página · 2026-11-27

- **Requisito:** REQ-00-09
- **Camada:** e2e
- **Teste primeiro:** `tests/e2e/_invariantes.spec.ts` (contra uma página de prova com defeitos plantados)
  - acusa dois H1, pulo de nível de título, imagem sem `alt` ou sem dimensões, rolagem horizontal, alvo menor que 44 px, âncora sem destino e `iframe` sem `title`
  - aprova a página sem defeitos
  - roda nos projetos `computador` (1440×900) e `celular` (390×844)
- **Pronto quando:** existe `conferirInvariantes(page)` em `tests/e2e/_invariantes.ts`, com axe para contraste; a lista é a de [docs/testing.md](../../docs/testing.md). **CI:** o job E2E roda os dois projetos e guarda relatório e traces como artefato na falha; o caso entra no `ci.spec.ts`.
- **Arquivos:** `tests/e2e/_invariantes.ts`, `tests/e2e/_invariantes.spec.ts`, `tests/e2e/_paginas-de-prova/`, `playwright.config.ts`, `.github/workflows/ci.yml`, `tests/infra/ci.spec.ts`
- **Fora do escopo:** invariantes por tipo de página (cada módulo).
- **Depende de:** T-0005, T-0012

**Decisões:** um `test()` por defeito, cada um numa página de prova mínima (`page.setContent`, sem
precisar de rota/servidor), em vez de uma página só com todos os defeitos juntos — a reprovação
fica inequívoca por tipo. Projetos do Playwright passaram de `chromium` para `computador`/`celular`
(1440×900 e 390×844), afetando também `fumaca.spec.ts` e `estilo.spec.ts`, que agora rodam nos
dois tamanhos (sem motivo para não rodar). `.github/workflows/ci.yml` não mudou: o job E2E já
roda `pnpm run test:e2e` (que agora cobre os dois projetos sozinho) e já guarda o relatório na
falha, desde a T-0012.

### [x] T-0011 · A `main` só aceita o que passou em tudo, inclusive nas verificações de segurança · 2026-11-27

- **Requisito:** REQ-00-10, REQ-00-12
- **Camada:** infra
- **Teste primeiro:** `tests/infra/ci.spec.ts` (casos novos no mesmo arquivo)
  - o `ci.yml` roda `format:check`, `lint`, `lint:marca`, `typecheck`, `test:cobertura`, `test:e2e` e `build`
  - existe o job **Segurança**, com varredura de segredos (gitleaks) e `pnpm audit --prod --audit-level=high`
  - em `pull_request`, a revisão de dependências reprova dependência nova com vulnerabilidade alta
  - existe o `codeql.yml`, para `javascript-typescript`, em PR, em push na `main` e uma vez por semana
  - o Dependabot cobre `npm`, `github-actions` e `docker`
  - nenhum workflow pede permissão de escrita além de `security-events: write` no CodeQL
  - o job Segurança está no `needs` do **CI ok**
- **Pronto quando:** o PR desta task passa com todos os jobs; `sh scripts/aplicar-ruleset.sh --conferir` mostra o ruleset ativo na `main` com os checks `CI ok` e `Título do PR`.
- **Arquivos:** `.github/workflows/ci.yml`, `.github/workflows/codeql.yml`, `.github/dependabot.yml`, `tests/infra/ci.spec.ts`
- **Fora do escopo:** publicação (T-1318); mutação (T-0121); Lighthouse, regressão visual e backend externo (módulo 13).
- **Depende de:** T-0006, T-0009, T-0010, T-0012

**Decisões:** `codeql.yml` fica fora do agregador `CI ok` de propósito — é informativo (achado pede
triagem), não bloqueia merge, mesmo padrão que o Lighthouse do módulo 13 vai seguir. A revisão de
dependências (`dependency-review-action`) é um passo `if: pull_request` dentro do job Segurança,
não um job separado — por isso o `CI ok` também passou a aceitar `skipped` (nenhum job hoje depende
de outro, então "pulado" só pode ser de propósito, nunca herdado de uma falha). `pnpm audit --prod`
encontrou 1 vulnerabilidade moderada (abaixo de `--audit-level=high`, não reprova); registrar para
acompanhar quando aparecer um corretivo.

---

## Pendências

- [encerrada: aplicado; o ruleset "Protege a main" está ativo (conferido em 01/12)] **Aplicar o ruleset.** O `ruleset-main.json` só protege depois de aplicado: rodar `sh scripts/aplicar-ruleset.sh` logo depois do primeiro PR (o que traz os workflows). A T-0011 confere que continua ativo.
- [cliente D8] **Hospedagem (premissa P6 do PRD).** O CI ficou no GitHub Actions (ADR 0014). O provedor de hospedagem continua a confirmar com o TI; a T-1318 só publica a imagem.
- [encerrada: a suíte não passou de 10 min; a disputa entre workers foi resolvida na T-0120] **Tempo do job E2E.** Quando passar de 10 minutos, dividir em fatias (`--shard`) com matriz. Abrir task no módulo em que isso acontecer. **Sintoma relacionado, mas diferente, visto na T-0120:** a suíte inteira continua rodando bem dentro de 1 minuto (não bateu os 10 min), mas a página de prova do kernel (14 componentes hidratando de uma vez) tornou o lote inicial de testes em paralelo (6 workers) pesado a ponto de testes ocasionalmente passarem do tempo limite padrão de 30 s — concorrência de CPU entre workers, não duração total. Resolvido com três ajustes em `tests/e2e/kernel.spec.ts`/`playwright.config.ts`: `test.describe.configure({ mode: 'serial' })` nos testes da página do kernel (não competem entre si por um worker cada), `globalSetup` esquentando a rota antes do primeiro lote, e `test.slow()`/tempo limite maior nas asserções mais sensíveis à hidratação. Confirmado estável em várias rodadas seguidas de `pnpm test:e2e` depois do ajuste. Vale o mesmo padrão (`mode: 'serial'`) se uma futura página de prova também ficar pesada.
- [task T-1417] **Numeração dos marcos.** O roadmap vai de M0 a M6; o campo "Marco" de algumas specs usa outra numeração (a 13 diz M10; a 12, M9; as 09, 10 e 11, M8). Alinhar pelo roadmap.
- [encerrada: decisão registrada; `mocks:sincronizar --conferir` roda no CI] **Valida contra `mocks/fixtures`, não `docs/api/examples`.** O `validar_contratos.py` original validava a fonte; este teste valida o que o servidor de mocks serve de verdade (T-0008), resolvendo o nome do arquivo do `externalValue` do OpenAPI direto em `mocks/fixtures/`. As duas pastas continuam precisando ficar em dia (`pnpm mocks:sincronizar --conferir`, no CI desde a T-0008).
- [encerrada: dependência instalada e em uso] **`ajv-formats` entrou** para `format: date`/`format: email` do schema serem checados de verdade, não só ignorados com aviso (como o `ajv` puro faz).
- [task T-1416] **`validar_contratos.py` não é mais chamado pelo `conferir.sh`**, mas continua no repositório — apagar é decisão do dev (fora do escopo). `requirements.txt` não mudou: ainda serve o Python, se alguém rodar à mão.
- [encerrada: os e2e rodam contra o servidor Nuxt de verdade e usam `_falha` do mock] **Núcleo puro + invólucro fino.** `responderFixture` (server/utils/mock.ts) não usa `#imports` nem lê `useRuntimeConfig()`: lê `process.env.NUXT_PUBLIC_API_BASE` direto (é exatamente o que o runtimeConfig público faria) e recebe query/instância por parâmetro. Testável com Vitest puro, sem subir o Nitro. A rota (`navegacao.get.ts`) só liga isso a `getQuery`/`setResponseStatus`/`createError` do h3, com import explícito. Confirmado de ponta a ponta à mão contra `bin/pnpm dev` (GET normal, `_falha=500` com `content-type: application/problem+json`, `_atraso=300` demorando de verdade, `NUXT_PUBLIC_API_BASE` externo devolvendo 404) — nenhum teste automatizado cobre esse caminho completo hoje; é a mesma lacuna já registrada na T-0007.
- [encerrada: dependência instalada] **`@types/node` estava faltando.** `server/**` é tipado pelo Nuxt (diferente de `tests/infra/`/`scripts/`, que ficam fora do `nuxt typecheck` — Pendência da T-0003); sem o pacote, `node:fs`, `node:path` e `process` quebravam o typecheck. Instalado como devDependency, na versão da linha do Node 22.
- [encerrada: decisão registrada no `.prettierignore`] **`mocks/fixtures/` saiu do Prettier.** `pnpm format` reformatava a cópia (não a origem, que já estava fora via `docs/`), fazendo `mocks:sincronizar --conferir` acusar divergência por espaçamento, com o conteúdo idêntico. Mesmo padrão da T-0005/T-0006: cópia fiel da fonte, formatação não é o que se verifica aqui.
- [encerrada: feito nas 8 layers] **`ui/` precisou ser registrada como pasta de componentes em cada `nuxt.config.ts` de layer.** Sem isso, `<SpriteDeIcones>` e `<Icone>` não resolviam (Nuxt só auto-escaneia `components/` por padrão; um nome de pasta próprio pede `components: [{ path: './ui', pathPrefix: false }]`). Descoberto rodando o dev server de verdade — passava limpo no Vitest porque o teste não sobe o Nuxt inteiro. Registrado nas 8 layers de uma vez, já que toda vai precisar.
- [encerrada: corrigido; os e2e passaram a rodar contra o servidor Nuxt de verdade] **`import.meta.glob` com caminho absoluto ("/app/...") funcionava no Vitest isolado e falhava silenciosamente no `nuxt dev` real** (sprite saía vazio, sem erro). A raiz que o Vite usa para resolver um glob "/" muda entre o Vitest puro e o pipeline do Nuxt. Troquei para caminho relativo ao próprio `sprite.ts` (`../../../app/assets/icons/...`), que não depende de qual raiz está em uso. Só descobri rodando o `nuxt dev` e lendo o HTML de verdade — nenhum teste automatizado pegou isso (fica como pendência de cobertura: nenhum teste roda contra o dev server real hoje).
- [encerrada: movido para `eslint.config.mjs`] **Comentário de `<!-- eslint-disable -->` dentro de `<template>` vira nó real no HTML.** Movido para `eslint.config.mjs`, escopado ao arquivo, em vez de um comentário inline — evita poluir toda página.
- [encerrada: otimização sem requisito que a peça; aceita como está] **Peso do sprite:** ~22 KB de markup, inline em toda página (55 ícones + 1 variante). Puxar para um `sprite.svg` externo cacheável é uma otimização futura, não necessária agora.
- [task T-1418] **`.ts-selo-loja__icone` usa `--ts-acao` fora de botão.** Ao implementar a regra nova (não existia no `tools/brand_lint.py` original), achei um uso real no CSS do protótipo: o ícone do selo de confiança no rodapé da loja, não um controle clicável. Como a task diz que o CSS atual não deve precisar de correção, registrei como exceção nomeada (`EXCECOES_ACAO`, com seletor e motivo, igual ao padrão de `_axe-excecoes.ts`) em vez de afrouxar a regra geral ou editar o CSS. **Revisar com o design antes da T-1314** (auditoria de marca e privacidade): o uso está no limite do que a ADR 0006 descreve ("verde só em seguir, comprar, confirmar").
- [encerrada: limitação aceita; o parse leve basta para o CSS do projeto] **Lint de marca é line-based, não um parser de CSS completo.** Como o `tools/brand_lint.py` original. A regra do verde de ação usa um parse leve de blocos `seletor { declarações }` (regex, sem suporte real a `@media` aninhado além do primeiro nível); suficiente para o CSS atual, pode precisar de ajuste se aparecer um padrão mais aninhado.
- [encerrada: corrigido com `.filter()`] **`fs.globSync` com `exclude`:** a opção só poda diretório durante a varredura, não filtra o arquivo final — descobri isso rodando contra o CSS real (o filtro de `tokens*.css` não funcionava). Corrigido com um `.filter()` depois do glob.
- [encerrada: decisão registrada] **`no-restricted-imports` em vez de `import-x/no-restricted-paths`.** A regra de caminho do `eslint-plugin-import-x` precisa resolver o import a um arquivo real (`resolve()` do plugin); como quase nada dentro das layers existe ainda, ela saía em silêncio sem apontar nada. Troquei por `no-restricted-imports` (núcleo do ESLint), que casa com a *string* do import — funciona mesmo sem arquivo do outro lado. Desinstalei o `eslint-plugin-import-x`.
- [encerrada: decisão registrada] **Um bloco de config por (contexto × pasta), não um por regra.** Em flat config, duas entradas que configuram a mesma regra (`no-restricted-imports`) para o mesmo arquivo não somam: a última vence por inteiro. Por isso a restrição de camada (domain/application/ui) e a de contexto (só index.ts de fora) foram combinadas num `patterns` só, por combinação, em vez de em blocos separados.
- [encerrada: o aviso sumiu com o `nuxt.config.ts` de cada layer (T-0004)] **Aviso "Cannot extend config from `layers/shared/`".** O Nuxt 4 varre `layers/*` por convenção e tenta estender cada subpasta como layer (`@nuxt/kit`, `glob("layers/*", ...)`) — é como a T-0004 vai funcionar sem precisar listar `extends:` à mão no `nuxt.config.ts` raiz. Até lá, `layers/shared/` não tem `nuxt.config.ts` próprio, e o aviso aparece em `typecheck`, `build` e no projeto `nuxt` do Vitest; não é erro (sai sempre com código 0) e some quando a T-0004 criar o `nuxt.config.ts` de cada layer.
- [encerrada: decisão registrada] **Função de domínio e teste em arquivos separados.** A task citava só `prova.spec.ts`; separei em `prova.ts` (a função) + `prova.spec.ts` (o teste), porque a cobertura exclui todo `*.spec.ts` de `include` — com os dois juntos, `somar` ficaria de fora da medição e o relatório daria 0% em vez de 100%. Confirmado na prática: com um ramo sem teste, `pnpm test:cobertura` reprova citando `"**/domain/**" threshold (90%)`, com o arquivo e a linha.
- [encerrada: decisão registrada] **`tokens-fonts-web.css` teve o `url(../fonts/...)` reescrito para `url(/fonts/...)`.** No protótipo esse CSS é servido ao lado de uma pasta `fonts/` irmã; aqui as fontes vão para `public/fonts/` (servido na raiz) e o CSS global, para `app/assets/css/` (processado pelo Vite) — o relativo original não alcançaria `public/`. É a única mudança de conteúdo nos arquivos copiados; nenhuma classe mudou.
- [encerrada: decisão registrada no `.prettierignore`] **`app/assets/css/` fora do Prettier.** Todo CSS daqui vem do protótipo, verbatim (ADR 0006); reformatar aumentaria o diff contra a fonte sem ganho — a qualidade desse CSS é do lint de marca (T-0006), não do Prettier.
- [encerrada: as páginas dos módulos 03, 08, 09, 11 e 12 importam essas folhas] **`catalogo.css`, `comparar.css`, `home.css` e `institucional.css` copiados, ainda sem página que os use.** Ficam disponíveis para import quando a task da página chegar (T-03xx, T-08xx, T-09xx, T-11xx); nenhum nuxt.config.ts os carrega global.
- [encerrada: nenhum falso positivo de auto-import apareceu até o módulo 12] **ESLint sem o módulo `@nuxt/eslint`.** Optei por `typescript-eslint` + `eslint-plugin-vue` direto em `eslint.config.mjs`, sem instalar `@nuxt/eslint` nem tocar `nuxt.config.ts` (fora do "Arquivos" da T-0002). Perde-se a detecção automática de auto-imports do Nuxt nas regras de lint; se isso gerar falso positivo mais adiante (variável de auto-import marcada como não definida), revisitar e trocar pelo módulo oficial.
- [encerrada: decisão registrada] **`vue/multi-word-component-names` desligada.** O roteamento por arquivo do Nuxt exige nomes de um termo só (`index.vue`, `error.vue`, futuramente `[id].vue`); a regra recomendada do `eslint-plugin-vue` reprovava isso. Desligada globalmente para `**/*.vue`.
- [encerrada: decisão registrada no `.prettierignore`] **Prettier não cobre `docs/`, `specs/`, `prompts/` nem os `.md` da raiz.** Essa prosa foi revisada em sessões anteriores com formatação própria; reformatá-la agora geraria um diff gigante e alheio ao escopo desta task. `format`/`format:check` cobrem o código (TS, Vue, JSON, configs) e crescem com o projeto.
- [encerrada: decisão registrada] **`nuxt typecheck` em vez de `tsc --noEmit` direto.** O `tsconfig.json` da T-0001 é só um arquivo de projeto-referência (`files: []` + `references`) que o Nuxt gera; `strict` e `noUncheckedIndexedAccess` já vêm ligados por padrão nos tsconfigs gerados (confirmado, não precisou tocar `nuxt.config.ts`). A fixture de `any` implícito do teste mora em `tests/nuxt/_prova/`, o único padrão de `tests/**` que o Nuxt já inclui; `layers/*/domain` e `application/` (que ainda não existem) vão precisar de atenção na T-0004.
- [task T-1415] **Jobs sem `actions/setup-node`.** Qualidade, Testes, E2E e Build rodam tudo via `docker compose run --rm app`, na mesma imagem `dev` do projeto (consistente com "nada se instala fora do contêiner", ADR 0014), em vez de instalar Node direto no runner com `actions/setup-node` + `cache: pnpm`. Cada job builda a imagem com `cache-from/to: type=gha,scope=dev` (o mesmo escopo da "Imagem dev"); como rodam em paralelo, no primeiro PR nenhum reaproveita o cache dos outros (a cache só fica disponível depois que a execução que a gravou termina) — a partir do próximo push, todos se beneficiam do cache da execução anterior. Revisitar se o tempo total do CI incomodar: compartilhar uma imagem só construída (artefato ou GHCR) entre os jobs, em vez de reconstruir em cada um.
- [task T-1413] **`tests/infra/**` fora do `nuxt typecheck`.** Os tsconfig gerados pelo Nuxt só incluem `tests/nuxt/**`; arquivos em `tests/infra/*.spec.ts` (como o `ci.spec.ts` e o `qualidade.spec.ts` desta e da T-0002) não são typecheckados por `pnpm typecheck`, nem pelo Vitest (que só transpila, não confere tipo). Um erro de tipo nesses arquivos de teste passaria em silêncio. Avaliar `vitest --typecheck` ou alargar o include de alguma das layers quando isso incomodar.
- [task T-1415] **Repetição entre os jobs.** Os cinco jobs que buildam a imagem `dev` (Imagem dev, Qualidade, Testes, E2E, Build) repetem os mesmos três passos (checkout, setup-buildx, ler o `.nvmrc`, build). Extrair para uma action composta em `.github/actions/` quando o CI crescer mais, para não repetir a cada task.
- [task T-1414] **O pnpm baixa o próprio binário a cada comando.** Todo `bin/pnpm` começa com "Downloading the pnpm 12.23.0 binary", alguns segundos por execução, porque o contêiner é descartado e o cache não fica na imagem. Ajustar o `Dockerfile` (T-0000) para o binário já vir na imagem; conferir no `scripts/conferir-ambiente.sh`.
- [encerrada: regra registrada; vale para quem instalar dependência] **Política de instalação do pnpm 12.** Pacote publicado há menos de um dia é recusado, e script de instalação só roda para o que está em `allowBuilds` do `pnpm-workspace.yaml` (hoje, só `esbuild`). Na T-0001 o `vue-router` ficou na 5.5.1 por isso. Dependência nova que precise de script de build entra nessa lista na task que a instala.
- [task T-1416] **Verificadores em dois lugares.** `scripts/handoff/` deste repositório é a cópia que vale. As de `tools/handoff/` no repositório de discovery ficaram para o dev decidir.
