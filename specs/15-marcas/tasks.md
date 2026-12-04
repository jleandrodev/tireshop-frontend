# Tasks 15 — Marcas e menu

Spec: [spec.md](spec.md). Ciclo e portões: [../README.md](../README.md).

---

### [x] T-1501 · A marca entra no PRD e nas specs — 2026-12-04

- **Requisito:** REQ-15-01
- **Camada:** infra
- **Teste primeiro:** `tests/infra/specs.spec.ts`
- **Pronto quando:** o módulo 15 passa nas conferências.
- **Arquivos:** `docs/prd.md`, `specs/15-marcas/`, `specs/roadmap.md`
- **Depende de:** T-1450

### [x] T-1502 · A URL antiga de marca tem destino — 2026-12-04

- **Requisito:** REQ-15-05
- **Camada:** domínio
- **Teste primeiro:** `layers/shared/routing/legado.spec.ts`
- **Pronto quando:** as 17 URLs de produção levam à página da marca.
- **Arquivos:** `layers/shared/routing/legado.ts`
- **Depende de:** T-1501
- **Decisões:** vale o id, não o nome. Constellation (47) não é redirecionada.

### [x] T-1503 · O servidor responde 301 — 2026-12-04

- **Requisito:** REQ-15-05
- **Camada:** infra
- **Teste primeiro:** `tests/e2e/marcas.spec.ts`
- **Pronto quando:** CA-15-04.
- **Arquivos:** `server/middleware/redirecionamentos.ts`, `docs/adr/0008-rotas-isoladas.md`
- **Depende de:** T-1502

### [x] T-1504 · O mock tem a categoria de cada marca — 2026-12-04

- **Requisito:** REQ-15-01
- **Camada:** mock
- **Teste primeiro:** `server/utils/mock-catalogo.spec.ts`
- **Pronto quando:** toda marca da navegação tem categoria válida no contrato.
- **Arquivos:** `docs/api/examples/_base/categorias.json`, `mocks/fixtures/_base/categorias.json`
- **Depende de:** T-1501
- **Decisões:** sem texto de apoio nem perguntas: não há texto do cliente para as 16 marcas. Dez delas não têm produto no mock, e não se inventou produto.

### [x] T-1505 · A navegação liga cada marca à sua página — 2026-12-04

- **Requisito:** REQ-15-03
- **Camada:** mock
- **Teste primeiro:** `layers/conteudo/adapters/http/http-navegacao-repository.spec.ts`
- **Pronto quando:** as 17 marcas têm `href` interno.
- **Arquivos:** `docs/api/examples/navegacao.json`, `mocks/fixtures/navegacao.json`, `layers/conteudo/domain/__fabricas__/navegacao.ts`
- **Depende de:** T-1504

### [x] T-1506 · Marca sem pneu tem estado próprio e não é indexada — 2026-12-04

- **Requisito:** REQ-15-02
- **Camada:** ui
- **Teste primeiro:** `layers/catalogo/ui/components/VitrineProdutos.spec.ts`
- **Pronto quando:** CA-15-02.
- **Arquivos:** `layers/catalogo/ui/components/VitrineProdutos.vue`, `application/metadados-da-categoria.ts`, `app/pages/c/[slug].vue`
- **Depende de:** T-1505

### [x] T-1507 · O carrossel da Home leva às marcas sem recarregar o site — 2026-12-04

- **Requisito:** REQ-15-03
- **Camada:** ui
- **Teste primeiro:** `layers/conteudo/ui/components/CarrosselMarcas.spec.ts`
- **Pronto quando:** CA-15-03.
- **Arquivos:** `layers/conteudo/ui/components/CarrosselMarcas.vue`
- **Depende de:** T-1505

### [x] T-1508 · O menu do celular lista as marcas — 2026-12-04

- **Requisito:** REQ-15-03
- **Camada:** ui
- **Teste primeiro:** `layers/conteudo/ui/components/MenuCelular.spec.ts`
- **Pronto quando:** CA-15-03 no celular.
- **Arquivos:** `layers/conteudo/ui/components/MenuCelular.vue`, `SiteCabecalho.vue`, `app/assets/css/componentes.css`
- **Depende de:** T-1505

### [x] T-1509 · Oficinas Conveniadas sai do menu — 2026-12-04

- **Requisito:** REQ-15-04
- **Camada:** mock
- **Teste primeiro:** `layers/conteudo/adapters/http/http-navegacao-repository.spec.ts`
- **Pronto quando:** CA-15-05.
- **Arquivos:** `docs/api/examples/navegacao.json`, `mocks/fixtures/navegacao.json`
- **Depende de:** T-1505
- **Decisões:** o link do rodapé "Entrega em oficina conveniada" fica: o pedido foi o menu (D16).

### [x] T-1510 · As marcas funcionam de ponta a ponta — 2026-12-04

- **Requisito:** REQ-15-01, REQ-15-02, REQ-15-03, REQ-15-04, REQ-15-05
- **Camada:** e2e
- **Teste primeiro:** `tests/e2e/marcas.spec.ts`
- **Pronto quando:** CA-15-01 a CA-15-05, invariantes e axe.
- **Arquivos:** `tests/e2e/marcas.spec.ts`
- **Depende de:** T-1503, T-1506, T-1507, T-1508, T-1509

---

## Pendências

- [cliente D16] **Constellation.** O site atual tem `/3/47/Constellation`; a marca não está no menu e a URL fica em 404.
- [cliente D16] **Textos das marcas.** As 16 páginas novas não têm texto de apoio nem perguntas frequentes.
- [cliente D16] **Oficina conveniada no rodapé.** O link "Entrega em oficina conveniada" continua no rodapé.
- [cliente D11] **Marca vazia no sitemap.** O sitemap segue o menu, então lista também marca sem pneu (que é `noindex`). Com o catálogo real, confirmar se toda marca do menu tem pneu.
