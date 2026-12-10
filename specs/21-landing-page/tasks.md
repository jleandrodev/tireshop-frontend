# Tasks 21 — Landing page em blocos

Spec: [spec.md](spec.md). Ciclo e portões: [../README.md](../README.md).

Ordem: de cima para baixo. Uma task por vez. Todo comando roda no contêiner: `pnpm x` é `bin/pnpm x`.

---

### [x] T-2101 · O domínio da landing page: blocos tipados, um H1 e o que buscar · 2026-12-10

- **Requisito:** REQ-21-02, REQ-21-03
- **Camada:** domínio
- **Teste primeiro:** `layers/conteudo/domain/pagina-em-blocos.spec.ts`
  - a ordem recebida se mantém; só a primeira `abertura` fica; sem `abertura`, uma vazia entra depois dos banners do começo
  - `temBloco`, `categoriasDasVitrines` (sem repetição) e `perguntasDaPagina`
- **Pronto quando:** `PaginaEmBlocos` e `BlocoDaPagina` (12 tipos) estão em `layers/conteudo/domain/pagina-em-blocos.ts`, com a fábrica.
- **Arquivos:** `layers/conteudo/domain/pagina-em-blocos.ts`, `layers/conteudo/domain/__fabricas__/pagina-em-blocos.ts`
- **Depende de:** T-1101
- **Decisões:** o contexto é o Conteúdo (como a Home e o Sobre nós); os blocos de outro contexto só marcam o lugar, e a vitrine diz a categoria.

### [x] T-2102 · O adaptador lê `GET /paginas/{slug}` e ignora o bloco que não conhece · 2026-12-10

- **Requisito:** REQ-21-02, REQ-21-04
- **Camada:** adaptador
- **Teste primeiro:** `layers/conteudo/adapters/http/pagina-em-blocos.mapper.spec.ts`
  - a fixture vira os 12 blocos na ordem; tipo desconhecido, bloco fora do formato e HTML proibido ficam de fora; sem título, SEO, `indexavel` ou `blocos`, a página está fora do contrato
- **Pronto quando:** `PaginaEmBlocosSchema`, `BlocoDaPaginaSchema` e o mapper existem; a página valida inteira e cada bloco vale por si.
- **Arquivos:** `layers/conteudo/adapters/http/pagina-em-blocos.schema.ts`, `layers/conteudo/adapters/http/pagina-em-blocos.mapper.ts`
- **Depende de:** T-2101

### [x] T-2103 · A porta, o repositório HTTP e o caso de uso da landing page · 2026-12-10

- **Requisito:** REQ-21-02, REQ-21-05
- **Camada:** aplicação
- **Teste primeiro:** `layers/conteudo/application/obter-pagina-em-blocos.spec.ts`, `layers/conteudo/adapters/http/pagina-em-blocos.mapper.spec.ts`
  - devolve a página do slug; slug inexistente ou inválido é `PaginaNaoEncontrada` (o inválido nem chega à porta); 404 do HTTP vira `PaginaNaoEncontrada`, 500 vira `ErroDeRede`
- **Pronto quando:** `ConteudoRepository.pagina`, `obterPaginaEmBlocos` e `useConteudo().obterPaginaEmBlocos` existem; o falso e o plugin de desenvolvimento (`?_falha_pagina=500`) também.
- **Arquivos:** `layers/conteudo/domain/portas.ts`, `layers/conteudo/adapters/http/http-conteudo-repository.ts`, `layers/conteudo/application/obter-pagina-em-blocos.ts`, `layers/conteudo/application/__falsos__/conteudo-repository-falso.ts`, `layers/conteudo/ui/composables/use-conteudo.ts`, `app/plugins/12.conteudo.ts`
- **Depende de:** T-2102

### [x] T-2104 · Os metadados da landing page · 2026-12-10

- **Requisito:** REQ-21-06
- **Camada:** aplicação
- **Teste primeiro:** `layers/conteudo/application/obter-pagina-em-blocos.spec.ts`
  - título, descrição e canônica `/lp/{slug}`; `noindex, follow` se `indexavel` é `false`, `index, follow` se é `true`; `FAQPage` só com perguntas
- **Pronto quando:** `metadadosDaPaginaEmBlocos` existe e a página o usa por `useMetadados`.
- **Arquivos:** `layers/conteudo/application/metadados-da-pagina-em-blocos.ts`
- **Depende de:** T-2103

### [x] T-2105 · A rota `/lp/{slug}` monta a página com os componentes que já existem · 2026-12-10

- **Requisito:** REQ-21-01, REQ-21-03, REQ-21-05, REQ-21-06
- **Camada:** ui
- **Teste primeiro:** `layers/shared/routing/rotas.spec.ts`, `server/routes/sitemap.xml.spec.ts`
  - `rotas.lp('modelo')` é `/lp/modelo` e volta como `{ tipo: 'lp', slug }`; `/lp` e `/lp/a/b` não são LP; o sitemap não tem `/lp/`
- **Pronto quando:** `app/pages/lp/[slug].vue` mostra cada bloco com `CarrosselBanners`, `SobreHero`, `FiltroPneus`, `VitrineOfertas`/`CardProduto`, `BlocoBeneficios`, `CarrosselMarcas`, `LojasDaHome`/`CartaoLoja`, `FaixaAvaliacoes`, `BlocosDeTexto`, `TextoDeApoio`, `Acordeao` e `BlocoContato`; 404 e estado de erro; `routeRules` de uma hora.
- **Arquivos:** `layers/shared/routing/rotas.ts`, `app/pages/lp/[slug].vue`, `nuxt.config.ts`
- **Depende de:** T-2104
- **Decisões:** a busca de pneus, as lojas e a nota reaproveitam as chamadas do layout (mesmas chaves), então são chamadas sempre, sem custo; só as vitrines dependem dos blocos.

### [x] T-2106 · O mock, o OpenAPI, o exemplo e o inventário do contrato · 2026-12-10

- **Requisito:** REQ-21-04
- **Camada:** mock
- **Teste primeiro:** `server/api/mock/paginas/[slug].get.spec.ts`, `tests/contract/adaptadores.spec.ts`
  - `modelo` responde a fixture, que valida no schema; slug desconhecido (inclusive `constructor`) é 404 em problem+json; `?_falha=500`; o contrato tem 50 operações e a nova está no inventário
- **Pronto quando:** `docs/api/openapi.yaml`, `docs/api/examples/pagina-modelo.json` (e `mocks/fixtures/`), `docs/api/endpoints/conteudo.md`, `tests/contract/_inventario.ts` e a proposta P5 em `docs/pendencias.md` concordam.
- **Arquivos:** `server/api/mock/paginas/[slug].get.ts`, `docs/api/openapi.yaml`, `docs/api/examples/pagina-modelo.json`, `tests/contract/_inventario.ts`, `docs/api/endpoints/conteudo.md`, `docs/pendencias.md`
- **Depende de:** T-2102

### [x] T-2107 · A vitrine de uma categoria no `CardProduto` · 2026-12-10

- **Requisito:** REQ-21-07
- **Camada:** aplicação
- **Teste primeiro:** `layers/catalogo/application/listar-vitrine-da-categoria.spec.ts`, `layers/catalogo/ui/composables/use-vitrines.spec.ts`, `layers/catalogo/ui/components/VitrineOfertas.spec.ts`
  - pede a categoria com 8 por página e nunca devolve mais de 8; uma chamada por categoria, estados sucesso, vazio e erro com "Tentar de novo"; a `VitrineOfertas` aceita título, introdução, link e âncora
- **Pronto quando:** `listarVitrineDaCategoria`, `useVitrines` e as props novas da `VitrineOfertas` existem; a Home não muda.
- **Arquivos:** `layers/catalogo/application/listar-vitrine-da-categoria.ts`, `layers/catalogo/ui/composables/use-vitrines.ts`, `layers/catalogo/ui/composables/use-catalogo.ts`, `layers/catalogo/ui/components/VitrineOfertas.vue`
- **Depende de:** T-0906

### [x] T-2108 · Benefícios e contato aceitam o título do bloco · 2026-12-10

- **Requisito:** REQ-21-03
- **Camada:** ui
- **Teste primeiro:** `layers/conteudo/ui/components/BlocosDaHome.spec.ts`, `layers/conteudo/ui/components/BlocoContato.spec.ts`
  - com `titulo`, os benefícios ganham o H2 antes dos H3; o contato usa o título recebido; sem ele, nada muda
- **Pronto quando:** as duas props opcionais existem e a Home e as políticas seguem iguais.
- **Arquivos:** `layers/conteudo/ui/components/BlocoBeneficios.vue`, `layers/conteudo/ui/components/BlocoContato.vue`
- **Depende de:** T-0909, T-1011

### [x] T-2109 · O e2e e as auditorias cobrem a landing page modelo · 2026-12-10

- **Requisito:** REQ-21-01, REQ-21-03, REQ-21-05, REQ-21-06, REQ-21-07
- **Camada:** e2e
- **Teste primeiro:** `tests/e2e/landing-page.spec.ts`
  - blocos na ordem com um H1; vitrine com até 8 cards aro 17; acordeão, contato e lojas; `noindex`, canônica e fora do sitemap; 404; erro com "Tentar de novo"; invariantes de página; no computador e no celular
- **Pronto quando:** `/lp/modelo` está em `tests/e2e/_paginas-modelo.ts` (SEO, JSON-LD, axe, carga e privacidade) e tudo passa.
- **Arquivos:** `tests/e2e/landing-page.spec.ts`, `tests/e2e/_paginas-modelo.ts`, `tests/e2e/auditoria-seo.spec.ts`
- **Depende de:** T-2105, T-2106, T-2107, T-2108

## Pendências

- [cliente D23] **Conteúdo definitivo da LP.** Os textos e a campanha de `/lp/modelo` são provisórios; a liveSEO e a TireShop mandam o conteúdo, que entra pela API (fixture no mock), sem mudar componente. Ao ficar definitivo, `indexavel: true`.
- [cliente D11] **Contrato `GET /paginas/{slug}` (proposta P5).** O backend confirma o formato dos blocos e o CMS onde o cliente os monta.
- [cliente D23] **LPs indexáveis no sitemap.** Quando houver LP com `indexavel: true`, o sitemap precisa de um endpoint que liste as páginas (ex.: `GET /paginas`); hoje nenhuma entra.
