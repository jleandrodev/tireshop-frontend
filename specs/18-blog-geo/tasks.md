# Tasks 18 — Blog: pedidos de GEO da liveSEO

Spec: [spec.md](spec.md). Ciclo e portões: [../README.md](../README.md).

---

### [x] T-1801 · O artigo tem resumo do texto no contrato — 2026-12-09

- **Requisito:** REQ-18-01
- **Camada:** adaptador
- **Teste primeiro:** `layers/blog/adapters/http/http-blog-repository.spec.ts`
- **Pronto quando:** `resumoDoTexto` em schema, domínio, mapper, OpenAPI, exemplo e mock; o exemplo de `pneu-ressecado` tem 3 frases e outro artigo tem `null`.
- **Arquivos:** `layers/blog/`, `docs/api/`, `mocks/fixtures/`, `server/utils/mock-blog.ts`
- **Depende de:** T-1626
- **Decisões:** campo obrigatório e anulável, como `linhaDeApoio`; o mapper tira espaços e trata texto em branco como `null`. No exemplo, as duas linhas "Resumo do conteúdo" saíram do corpo de `pneu-ressecado` e viraram o resumo (a migração que a liveSEO fará). Os outros 7 artigos ficam com `null`.

### [x] T-1802 · Link e envio apressado são recusados no domínio — 2026-12-09

- **Requisito:** REQ-18-05
- **Camada:** domínio
- **Teste primeiro:** `layers/blog/domain/avaliacao.spec.ts`
- **Pronto quando:** nome e comentário com `http://`, `https://`, `www.` ou domínio solto são recusados por campo; envio antes de 3 s dá erro `geral`; o envio sai com `website` vazio e `renderizadoEm`.
- **Arquivos:** `layers/blog/domain/`, `layers/blog/application/avaliar-artigo.ts`
- **Depende de:** T-1801
- **Decisões:** `temLink` e `faltaParaEnviar` vivem em `bloqueio-de-links.ts`, sem imports, para o mock usá-las. O relógio entra por parâmetro (`agora`), com `Date.now()` como padrão. O erro de campo vem antes da espera.

### [x] T-1803 · O corpo se divide na introdução — 2026-12-09

- **Requisito:** REQ-18-03
- **Camada:** domínio
- **Teste primeiro:** `layers/blog/domain/artigo.spec.ts`
- **Pronto quando:** `dividirCorpoNaIntroducao` separa os blocos antes do primeiro H2; as âncoras do resto são as do corpo inteiro.
- **Arquivos:** `layers/blog/domain/texto-do-artigo.ts`
- **Depende de:** T-1801

### [x] T-1804 · O mock recusa link, isca e envio apressado — 2026-12-09

- **Requisito:** REQ-18-05, REQ-18-06
- **Camada:** mock
- **Teste primeiro:** `server/utils/mock-blog.spec.ts`
- **Pronto quando:** 422 por campo para link; 202 sem publicar com a isca preenchida; 422 `geral` com menos de 3 s; a confirmação cita a moderação; o exemplo da requisição leva `website` e `renderizadoEm`.
- **Arquivos:** `server/api/mock/blog/artigos/[slug]/avaliacoes.post.ts`, `docs/api/`, `mocks/fixtures/`
- **Depende de:** T-1802
- **Decisões:** `EnvioDeAvaliacaoSchema` aceita `website` de até 200 caracteres (o backend decide o que fazer com ele); o mock devolve 202 para a isca, sem apontar erro, para o robô não aprender.

### [x] T-1805 · O formulário leva a isca e o tempo de abertura — 2026-12-09

- **Requisito:** REQ-18-05
- **Camada:** ui
- **Teste primeiro:** `layers/blog/ui/components/AvaliacoesDoArtigo.spec.ts`
- **Pronto quando:** a isca se chama `website`, fica fora da tela, com `tabindex="-1"` e `aria-hidden`; link e envio apressado param no formulário, com a frase pronta.
- **Arquivos:** `layers/blog/ui/components/FormularioAvaliacao.vue`, `app/assets/css/blog.css`
- **Depende de:** T-1802
- **Decisões:** a isca saiu de `display: none` para fora da tela, que robôs tratam como campo comum; a hora de abertura é lida no `onMounted` (no servidor não há relógio do leitor).

### [x] T-1806 · A página do artigo mostra o resumo e põe o sumário no lugar — 2026-12-09

- **Requisito:** REQ-18-02, REQ-18-03
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/blog.spec.ts`
- **Pronto quando:** CA-18-01 a CA-18-03.
- **Arquivos:** `app/pages/blog/[slug].vue`, `app/assets/css/blog.css`
- **Depende de:** T-1801, T-1803
- **Decisões:** o resumo fica no `header`, depois da linha de autor e datas e antes da capa; com resumo, o sumário vem antes do corpo inteiro; sem resumo, entre a introdução e o primeiro H2. Sem resumo, nenhum elemento é renderizado.

### [x] T-1807 · A home do blog mostra o texto só na primeira página — 2026-12-09

- **Requisito:** REQ-18-04
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/blog.spec.ts`
- **Pronto quando:** CA-18-05; o exemplo tem 2 parágrafos com links para as categorias; JSON-LD e metadados iguais.
- **Arquivos:** `app/pages/blog/index.vue`, `docs/api/examples/`, `mocks/fixtures/`
- **Depende de:** T-1801
- **Decisões:** `introducaoHtml` continua sendo o campo editável da API. O texto passa pelo `HtmlSeguro` do mapper. Não há categoria de moto no site nem no menu, então o texto não a cita.

### [x] T-1808 · O blog novo funciona de ponta a ponta — 2026-12-09

- **Requisito:** REQ-18-01, REQ-18-02, REQ-18-03, REQ-18-04, REQ-18-05, REQ-18-06
- **Camada:** e2e
- **Teste primeiro:** `tests/e2e/blog.spec.ts`
- **Pronto quando:** CA-18-01 a CA-18-07, mais o axe e os invariantes das páginas do blog.
- **Arquivos:** `tests/e2e/`, `docs/`
- **Depende de:** T-1804, T-1805, T-1806, T-1807
- **Decisões:** a nota média e as avaliações no HTML do servidor são conferidas por pedido HTTP, sem navegador. Os testes que enviam avaliação esperam 3,2 s (o tempo mínimo é real).

---

## Pendências

- [cliente D19] **reCAPTCHA ou Turnstile.** O antispam deste módulo (isca, tempo mínimo e bloqueio de links) não usa serviço externo; um desafio de verdade depende de o cliente escolher o serviço e do consentimento (RNF-08).
- [cliente D11] **Contrato é proposta.** `resumoDoTexto`, `website`, `renderizadoEm` e o 422 `geral` esperam o TI (docs/api/endpoints/blog.md).
- [cliente D17] **Texto da home do blog.** O exemplo é provisório; a liveSEO escreve o texto e escolhe os links. As categorias de SUV e pick-up, caminhão e agrícola ainda apontam para a loja atual.
