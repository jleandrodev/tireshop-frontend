# Mapa do repositório

## Contextos (`layers/`)

| Contexto | É dono de | Telas principais |
|---|---|---|
| `shared` | `Dinheiro`, `Result`, erros, cliente HTTP, formatação, **rotas** (`routing/`), componentes comuns | todas |
| `catalogo` | produtos, categorias, medida, busca de pneus, comparador, marcas | `/c/[slug]`, `/p/**`, `/comparar` |
| `carrinho` | itens, quantidade, totais vindos da API | `/cart`, minicart |
| `entrega` | simulação de frete por CEP | produto, `/cart` |
| `avaliacoes` | nota e depoimentos da loja e de produto | Home, produto, LP |
| `lojas` | as 5 lojas físicas, hub e página de loja (layout próprio, sem e-commerce: ADR 0009) | `/lojas/**` |
| `conteudo` | navegação, Home, políticas, institucional, landing pages em blocos | `/`, `/ajuda/**`, `/sobre-nos`, `/lp/[slug]` |
| `blog` | artigos, categorias do blog, autores, avaliações de artigo | `/blog/**` |
| `conta` | sessão, pedidos, dados e endereços do cliente (ADR 0015) | `/entrar`, `/minha-conta/**` |
| `relacionamento` | newsletter, Avise-me, formulário de contato | `/contato`, produto, rodapé |

## Fora das layers

| O quê | Onde |
|---|---|
| Páginas e layouts (só compõem) | `app/pages/`, `app/layouts/` |
| Ligação porta → adaptador, um arquivo por contexto | `app/plugins/` |
| CSS e tokens | `app/assets/css/` (tokens em `tokens*.css`) |
| Rotas do mock | `server/api/mock/`; utilitários em `server/utils/mock-*.ts` |
| Exemplos do contrato (origem) | `docs/api/examples/` |
| Cópia servida pelo mock (gerada) | `mocks/fixtures/` |
| Testes de contrato e inventário de operações | `tests/contract/`, `tests/contract/_inventario.ts` |
| E2E, páginas-modelo e invariantes | `tests/e2e/`, `_paginas-modelo.ts`, `_invariantes.ts` |
| Testes do próprio repositório (specs, CI, infra) | `tests/infra/` |
| Scripts | `scripts/` |
| CI | `.github/workflows/ci.yml` |

## Comandos

Tudo roda em contêiner (ADR 0014). Nada se instala na máquina.

| Para | Comando |
|---|---|
| Subir o app | `bin/pnpm dev` (porta 3000) |
| Um teste de unidade ou componente | `bin/pnpm test <caminho/do/arquivo.spec.ts>` |
| Um arquivo e2e | `bin/pnpm test:e2e <tests/e2e/arquivo.spec.ts>` |
| Suíte inteira | `bin/pnpm test` e `bin/pnpm test:e2e` |
| Qualidade | `bin/pnpm lint`, `bin/pnpm format:check`, `bin/pnpm typecheck`, `bin/pnpm lint:marca` |
| Copiar exemplos para o mock | `bin/pnpm mocks:sincronizar` |
