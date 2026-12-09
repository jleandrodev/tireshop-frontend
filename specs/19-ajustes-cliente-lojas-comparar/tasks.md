# Tasks 19 — Ajustes do cliente: topo da loja no celular e filtros do Comparar

Spec: [spec.md](spec.md). Ciclo e portões: [../README.md](../README.md).

---

### [x] T-1901 · O topo da loja no celular mostra "Solicite orçamento" · 2026-12-09

- **Requisito:** REQ-19-01
- **Camada:** ui
- **Teste primeiro:** `layers/lojas/ui/components/LojaCabecalho.spec.ts`
  - "Solicite orçamento" leva a classe `ts-lojahead__orcamento`, que o CSS mantém visível no celular; "Agendar serviço" segue com `ts-lojahead__extra` (escondido no celular)
- **Pronto quando:** o botão aparece no celular; o e2e de 390 px confere.
- **Arquivos:** `layers/lojas/ui/components/LojaCabecalho.vue`, `app/assets/css/institucional.css`, `tests/e2e/loja.spec.ts`
- **Depende de:** T-1216
- **Decisões:** o botão é o mesmo do computador (`ts-btn--ink`), mais compacto; não é o da Home porque o topo da loja é de outro layout (ADR 0009).

### [x] T-1902 · O Comparar pede só pneus com estoque · 2026-12-09

- **Requisito:** REQ-19-03, REQ-19-04
- **Camada:** aplicação
- **Teste primeiro:** `layers/catalogo/domain/criterio-de-listagem.spec.ts`, `layers/catalogo/application/listar-candidatos.spec.ts`, `server/utils/mock-catalogo.spec.ts`
  - o critério do seletor leva `disponibilidade=em_estoque`; item sem estoque que vier é descartado; o mock filtra por `disponibilidade`
- **Pronto quando:** OpenAPI, `docs/api/endpoints/catalogo.md` e o mock concordam; a proposta está em `docs/pendencias.md`.
- **Arquivos:** `layers/catalogo/domain/criterio-de-listagem.ts`, `layers/catalogo/application/listar-candidatos.ts`, `server/utils/mock-catalogo.ts`, `server/api/mock/produtos.get.ts`, `docs/api/openapi.yaml`
- **Depende de:** T-0806

### [x] T-1903 · Largura, altura e aro são filtros separados no caso de uso · 2026-12-09

- **Requisito:** REQ-19-02
- **Camada:** aplicação
- **Teste primeiro:** `layers/catalogo/domain/partes-da-medida.spec.ts`, `layers/catalogo/application/listar-candidatos.spec.ts`
  - o rótulo "225/45 R17" vira largura, altura e aro; as opções saem da faceta `medida`, ordenadas; cada filtro só mostra o que combina com os outros dois; a combinação vira as medidas do pedido
- **Pronto quando:** `listarCandidatos` aceita `{ largura, altura, aro, marca, preco }`.
- **Arquivos:** `layers/catalogo/domain/partes-da-medida.ts`, `layers/catalogo/application/listar-candidatos.ts`
- **Depende de:** T-1902

### [x] T-1904 · O seletor do Comparar tem os selects Largura, Altura e Aro · 2026-12-09

- **Requisito:** REQ-19-02
- **Camada:** ui
- **Teste primeiro:** `layers/catalogo/ui/components/SeletorDeComparacao.spec.ts`, `layers/catalogo/ui/composables/use-comparacao.spec.ts`
  - cinco `select` (Largura, Altura, Aro, Marca, Preço à vista); a medida do primeiro escolhido vira os três valores iniciais
- **Pronto quando:** a página Comparar usa os cinco filtros.
- **Arquivos:** `layers/catalogo/ui/components/SeletorDeComparacao.vue`, `layers/catalogo/ui/composables/use-comparacao.ts`, `app/assets/css/comparar.css`
- **Depende de:** T-1903

### [x] T-1905 · O e2e cobre o topo da loja no celular e os filtros do Comparar · 2026-12-09

- **Requisito:** REQ-19-01, REQ-19-02, REQ-19-03
- **Camada:** e2e
- **Teste primeiro:** `tests/e2e/comparar.spec.ts`, `tests/e2e/loja.spec.ts`
  - cascata Largura, Altura e Aro; pneu sem estoque não aparece; "Solicite orçamento" visível a 390 px
- **Pronto quando:** passam no CI.
- **Arquivos:** `tests/e2e/comparar.spec.ts`, `tests/e2e/loja.spec.ts`
- **Depende de:** T-1901, T-1904

## Pendências

- [encerrada: proposta registrada em docs/pendencias.md, "Propostas ao backend"] **`disponibilidade` e medida em partes.** O backend decide se aceita o filtro `disponibilidade` e se passa a devolver largura, altura e aro como facetas.
