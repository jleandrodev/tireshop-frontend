# Tasks 16 — Blog

Spec: [spec.md](spec.md). Ciclo e portões: [../README.md](../README.md).

---

### [x] T-1601 · O blog entra no escopo — 2026-12-04

- **Requisito:** REQ-16-01
- **Camada:** infra
- **Teste primeiro:** `tests/infra/specs.spec.ts`
- **Pronto quando:** o blog sai do fora de escopo; RF-24 a RF-27, D17 a D19, spec, tasks e docs do domínio.
- **Arquivos:** `docs/prd.md`, `specs/16-blog/`, `specs/roadmap.md`, `docs/domain/`, `docs/api/README.md`
- **Depende de:** T-1510

### [x] T-1602 · A camada do blog existe e respeita a arquitetura — 2026-12-04

- **Requisito:** REQ-16-01
- **Camada:** infra
- **Teste primeiro:** `tests/infra/arquitetura.spec.ts`
- **Pronto quando:** o lint e a cobertura conhecem o contexto.
- **Arquivos:** `layers/blog/`, `nuxt.config.ts`, `eslint.config.mjs`, `scripts/cobertura-contextos.ts`
- **Depende de:** T-1601

### [x] T-1603 · O corpo de texto aceita imagem com legenda — 2026-12-04

- **Requisito:** REQ-16-03
- **Camada:** adaptador
- **Teste primeiro:** `layers/conteudo/adapters/http/blocos.mapper.spec.ts`
- **Pronto quando:** o bloco `imagem` valida, é mapeado e desenhado.
- **Arquivos:** `layers/conteudo/`
- **Depende de:** T-1601
- **Decisões:** o teste ficou em `politica.mapper.spec.ts` e `BlocosDeTexto.spec.ts` (não há `blocos.mapper.spec.ts`); a leitura dos blocos virou `lerBlocosDeTexto`, na API pública do Conteúdo.

### [x] T-1604 · O domínio conhece artigo, autor e categoria — 2026-12-04

- **Requisito:** REQ-16-03
- **Camada:** domínio
- **Teste primeiro:** `layers/blog/domain/artigo.spec.ts`
- **Pronto quando:** sumário com âncoras sem repetição e minutos de leitura.
- **Arquivos:** `layers/blog/domain/`
- **Depende de:** T-1602, T-1603

### [x] T-1605 · O domínio conhece a avaliação do artigo — 2026-12-04

- **Requisito:** REQ-16-05
- **Camada:** domínio
- **Teste primeiro:** `layers/blog/domain/avaliacao.spec.ts`
- **Pronto quando:** o envio devolve erro por campo e o e-mail nunca volta.
- **Arquivos:** `layers/blog/domain/`
- **Depende de:** T-1604

### [x] T-1606 · Os casos de uso de leitura falam com a porta — 2026-12-04

- **Requisito:** REQ-16-01
- **Camada:** aplicação
- **Teste primeiro:** `layers/blog/application/ler-o-blog.spec.ts`
- **Pronto quando:** home, listas, artigo, categorias e autores, com os erros do kernel.
- **Arquivos:** `layers/blog/application/`
- **Depende de:** T-1604

### [x] T-1607 · Os casos de uso de avaliação listam e enviam — 2026-12-04

- **Requisito:** REQ-16-05
- **Camada:** aplicação
- **Teste primeiro:** `layers/blog/application/avaliar-artigo.spec.ts`
- **Pronto quando:** envio inválido não chega à porta.
- **Arquivos:** `layers/blog/application/`
- **Depende de:** T-1605, T-1606

### [x] T-1608 · As páginas do blog têm metadados e JSON-LD — 2026-12-04

- **Requisito:** REQ-16-06
- **Camada:** aplicação
- **Teste primeiro:** `layers/blog/application/metadados-do-blog.spec.ts`
- **Pronto quando:** texto de comentário não escapa do `script`; sem nota marcada quando é ilustrativa.
- **Arquivos:** `layers/blog/application/`
- **Depende de:** T-1606, T-1607

### [x] T-1609 · O contrato do blog é código — 2026-12-04

- **Requisito:** REQ-16-01, REQ-16-05
- **Camada:** adaptador
- **Teste primeiro:** `tests/contract/blog.spec.ts`
- **Pronto quando:** schemas, OpenAPI e exemplos concordam.
- **Arquivos:** `layers/blog/adapters/http/`, `docs/api/`
- **Depende de:** T-1605

### [x] T-1610 · O adaptador HTTP do blog mapeia e envia — 2026-12-04

- **Requisito:** REQ-16-01, REQ-16-05
- **Camada:** adaptador
- **Teste primeiro:** `layers/blog/adapters/http/http-blog-repository.spec.ts`
- **Pronto quando:** 404, 422, 429 e 202 viram resultados do domínio.
- **Arquivos:** `layers/blog/adapters/http/`
- **Depende de:** T-1609, T-1607

### [x] T-1611 · O mock tem artigos reais do blog atual — 2026-12-04

- **Requisito:** REQ-16-01
- **Camada:** mock
- **Teste primeiro:** `server/utils/mock-blog.spec.ts`
- **Pronto quando:** de 6 a 8 artigos de produção, nas 6 categorias, com imagens locais.
- **Arquivos:** `docs/api/examples/`, `mocks/fixtures/`, `public/img/blog/`
- **Depende de:** T-1609
- **Decisões:** o mock tem 8 artigos reais de produção (3 da Home), o autor "TireShop" como organização e 7 avaliações de exemplo em `pneu-ressecado`. Links para artigos fora do conjunto saíram do corpo; "como ler as medidas" foi para Informações técnicas, para as 6 categorias terem artigo. Introduções de categoria são texto provisório.

### [x] T-1612 · O mock serve os endpoints do blog — 2026-12-04

- **Requisito:** REQ-16-01, REQ-16-05
- **Camada:** mock
- **Teste primeiro:** `tests/contract/adaptadores.spec.ts`
- **Pronto quando:** cada endpoint responde no contrato; o envio não grava nada.
- **Arquivos:** `server/utils/mock-blog.ts`, `server/api/mock/blog/`, `tests/contract/`
- **Depende de:** T-1610, T-1611

### [x] T-1613 · A aplicação liga o blog: porta, rotas e cache — 2026-12-04

- **Requisito:** REQ-16-01
- **Camada:** ui
- **Teste primeiro:** `layers/shared/routing/rotas.spec.ts`
- **Pronto quando:** as rotas do blog são resolvidas e a porta é injetada.
- **Arquivos:** `app/plugins/18.blog.ts`, `layers/shared/routing/rotas.ts`, `nuxt.config.ts`
- **Depende de:** T-1612
- **Decisões:** `?_falha_blog=500` e `?_falha_avaliacoes=500` (só em desenvolvimento) simulam a falha no servidor para o e2e.

### [x] T-1614 · A paginação encurta com reticências — 2026-12-04

- **Requisito:** REQ-16-01, REQ-16-02
- **Camada:** ui
- **Teste primeiro:** `layers/shared/ui/components/Paginacao.spec.ts`
- **Pronto quando:** acima de 7 páginas, primeira, última e vizinhas (resolve a T-1410 do backlog).
- **Arquivos:** `layers/shared/ui/components/Paginacao.vue`
- **Depende de:** T-1601

### [x] T-1615 · Card de artigo, card de autor e categorias — 2026-12-04

- **Requisito:** REQ-16-01, REQ-16-03, REQ-16-04
- **Camada:** ui
- **Teste primeiro:** `layers/blog/ui/components/CardArtigo.spec.ts`
- **Pronto quando:** os componentes ligam às rotas do blog.
- **Arquivos:** `layers/blog/ui/components/`
- **Depende de:** T-1613

### [x] T-1616 · Sumário e corpo do artigo — 2026-12-04

- **Requisito:** REQ-16-03
- **Camada:** ui
- **Teste primeiro:** `layers/blog/ui/components/SumarioDoArtigo.spec.ts`
- **Pronto quando:** recolhido no celular; âncoras batem com os títulos.
- **Arquivos:** `layers/blog/ui/components/`
- **Depende de:** T-1615

### [x] T-1617 · A nota é escolhida por teclado e toque — 2026-12-04

- **Requisito:** REQ-16-05
- **Camada:** ui
- **Teste primeiro:** `layers/blog/ui/components/EscolhaDeNota.spec.ts`
- **Pronto quando:** grupo de opções com nome por estrela.
- **Arquivos:** `layers/blog/ui/components/`
- **Depende de:** T-1615

### [x] T-1618 · Formulário e lista de avaliações — 2026-12-04

- **Requisito:** REQ-16-05
- **Camada:** ui
- **Teste primeiro:** `layers/blog/ui/components/AvaliacoesDoArtigo.spec.ts`
- **Pronto quando:** estados vazio, erro e enviado; campo-isca; "ver mais".
- **Arquivos:** `layers/blog/ui/`
- **Depende de:** T-1617
- **Decisões:** o campo-isca fica fora da tela e da árvore de acessibilidade (`display: none`); o envio com ele preenchido não sai do navegador. Anti-spam de verdade depende de D19.

### [x] T-1619 · A home do blog — 2026-12-04

- **Requisito:** REQ-16-01, REQ-16-06
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/blog.spec.ts`
- **Pronto quando:** CA-16-01.
- **Arquivos:** `app/pages/blog/index.vue`, `layers/blog/ui/`
- **Depende de:** T-1608, T-1614, T-1615

### [x] T-1620 · A página de categoria do blog — 2026-12-04

- **Requisito:** REQ-16-02, REQ-16-06
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/blog.spec.ts`
- **Pronto quando:** CA-16-02.
- **Arquivos:** `app/pages/blog/categoria/[slug].vue`
- **Depende de:** T-1619

### [x] T-1621 · A página do artigo — 2026-12-04

- **Requisito:** REQ-16-03, REQ-16-05, REQ-16-06
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/blog.spec.ts`
- **Pronto quando:** CA-16-03 a CA-16-06; falha nas avaliações não derruba o artigo.
- **Arquivos:** `app/pages/blog/[slug].vue`
- **Depende de:** T-1616, T-1618, T-1619

### [x] T-1622 · Autores e página de autor — 2026-12-04

- **Requisito:** REQ-16-04, REQ-16-06
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/blog.spec.ts`
- **Pronto quando:** lista e perfil, com paginação e 404.
- **Arquivos:** `app/pages/blog/autores.vue`, `app/pages/blog/autor/[slug].vue`
- **Depende de:** T-1619

### [x] T-1623 · As URLs do blog atual são redirecionadas — 2026-12-04

- **Requisito:** REQ-16-07
- **Camada:** domínio
- **Teste primeiro:** `layers/shared/routing/legado.spec.ts`
- **Pronto quando:** CA-16-07, sem laço em `/blog`; slugs `categoria`, `autores` e `autor` reservados.
- **Arquivos:** `layers/shared/routing/legado.ts`
- **Depende de:** T-1613
- **Decisões:** as expressões diferenciam maiúsculas; os três slugs de produção com `_` ou `--` vão para o formato de `Slug` (D18).

### [x] T-1624 · O site aponta para o blog novo — 2026-12-04

- **Requisito:** REQ-16-08
- **Camada:** ui
- **Teste primeiro:** `layers/conteudo/ui/components/BlogDaHome.spec.ts`
- **Pronto quando:** CA-16-08.
- **Arquivos:** `docs/api/examples/`, `mocks/fixtures/`, `layers/conteudo/`
- **Depende de:** T-1619
- **Decisões:** `href` do artigo em `GET /home` passou a aceitar caminho do site; `BlogDaHome` perdeu a prop `hrefTodos`.

### [x] T-1625 · O sitemap lista o blog — 2026-12-04

- **Requisito:** REQ-16-06
- **Camada:** infra
- **Teste primeiro:** `server/routes/sitemap.xml.spec.ts`
- **Pronto quando:** artigos, categorias e autores; falha da API continua 503.
- **Arquivos:** `server/routes/sitemap.xml.ts`, `layers/shared/seo/sitemap.ts`
- **Depende de:** T-1612

### [x] T-1626 · O blog funciona de ponta a ponta e passa nas auditorias — 2026-12-04

- **Requisito:** REQ-16-01, REQ-16-05, REQ-16-06, REQ-16-07, REQ-16-08
- **Camada:** e2e
- **Teste primeiro:** `tests/e2e/blog.spec.ts`
- **Pronto quando:** critérios de aceite, SEO, JSON-LD, axe, privacidade e Lighthouse.
- **Arquivos:** `tests/e2e/`, `lighthouserc.json`, `README.md`
- **Depende de:** T-1620, T-1621, T-1622, T-1623, T-1624, T-1625
- **Decisões:** o `Paginacao` e as auditorias do módulo 13 cobrem o blog (5 páginas-modelo); Lighthouse mede `/blog` e um artigo.

---

## Pendências

- [cliente D17] **Nome e textos do blog.** O H1 é o de produção; as introduções das categorias são provisórias; o único autor é a organização "TireShop" (sem foto nem credencial).
- [cliente D18] **Migração dos artigos.** Cerca de 150 artigos precisam estar na API antes da virada: sem eles, o 301 cai em 404.
- [cliente D18] **Slugs fora do formato.** `cinco_nomes_de_carros_de_corrida_mais_famosos_da_historia`, `direcao_defensiva` e `icenciament--saiba-quando-fazer-valor-e-mais` são redirecionados para a forma com um hífen; a API precisa publicá-los assim (e o terceiro parece um erro de digitação de "licenciamento").
- [cliente D19] **Moderação, anti-spam e LGPD.** O envio vai para uma fila que ainda não existe; há só um campo-isca; falta o prazo de guarda do e-mail. As avaliações do mock são exemplos e não são marcadas no JSON-LD.
- [cliente D11] **Contrato do blog é proposta.** `/blog/**` (docs/api/endpoints/blog.md) espera o TI.
