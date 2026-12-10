# Spec 21 — Landing page em blocos

| | |
|---|---|
| Marco | M11 |
| Contexto do domínio | [Conteúdo](../../docs/domain/conteudo.md), com blocos de Catálogo, Lojas e Avaliações |
| Telas do protótipo | Sem protótipo. Reaproveita a Home (`index.html`) e o Sobre nós (`sobre-nos.html`) |
| ADRs que se aplicam | 0002, 0003, 0004, 0006, 0011 |
| Depende de | Módulos 00 a 19 |

## 1. Objetivo

Ter um modelo de landing page (LP) que o cliente e a liveSEO possam montar só com conteúdo: a API
devolve o título, o SEO e uma lista ordenada de blocos tipados, e cada bloco vira um componente que
o site já tem. A LP de exemplo, `/lp/modelo`, é uma campanha de pneus aro 17 com textos
provisórios; o conteúdo definitivo chega depois e entra pela API, sem mudar componente. Enquanto o
conteúdo for de exemplo, a página fica `noindex` e fora do sitemap.

## 2. Requisitos

| Id | Requisito | RF do PRD |
|---|---|---|
| REQ-21-01 | A rota `/lp/{slug}` existe em `rotas.ts` (`rotas.lp`, `resolverRota`) e monta a página a partir de `GET /paginas/{slug}`. | RF-17 |
| REQ-21-02 | O contrato `PaginaEmBlocos` traz `slug`, `titulo` (H1), `seo`, `indexavel` e `blocos[]`, cada bloco de um tipo: `banner`, `abertura`, `beneficios`, `busca`, `vitrine`, `marcas`, `lojas`, `avaliacoes`, `texto`, `textoDeApoio`, `perguntas`, `contato`. Bloco de tipo desconhecido ou fora do formato é ignorado sem quebrar a página. | RF-17 |
| REQ-21-03 | A página tem um H1 só (o `titulo`, na primeira `abertura`; sem `abertura`, uma vazia entra depois dos banners do começo), títulos sem pulo de nível, nenhuma violação do axe, alvos de toque de 44 px e tudo o que é editorial no HTML do servidor. | RNF-01, RNF-02 |
| REQ-21-04 | O contrato está no schema Zod do adaptador, no `openapi.yaml`, no exemplo `pagina-modelo.json` (espelhado no mock), na rota de mock, no inventário do contrato e em `docs/api/endpoints/conteudo.md`, e é a proposta P5 ao backend em `docs/pendencias.md`. | RF-17 |
| REQ-21-05 | Slug inexistente (ou com formato inválido) responde 404; falha da API mostra o estado de erro com "Tentar de novo". | RF-17, RNF-06 |
| REQ-21-06 | Os metadados vêm de `seo`; a canônica é `/lp/{slug}`; `indexavel: false` leva `noindex, follow` e a página não entra no sitemap; o bloco `perguntas` vira o `FAQPage`. | RNF-01 |
| REQ-21-07 | O bloco `vitrine` mostra até 8 produtos da categoria do bloco no `CardProduto`, buscados no navegador, com esqueletos, "Tentar de novo" e Comprar ligado ao carrinho. | RF-17, RF-09 |

## 3. Critérios de aceite

**CA-21-01 · Blocos na ordem**
- **Dado** a fixture `pagina-modelo.json`
- **Quando** abro `/lp/modelo`
- **Então** banner, apresentação com o H1, busca, vitrine, benefícios, texto, marcas, lojas, avaliações, texto de apoio, perguntas e contato aparecem nessa ordem, com um H1 só

**CA-21-02 · Vitrine da categoria**
- **Dado** o bloco `vitrine` com `categoria: carros-aro-17`
- **Quando** a página carrega no navegador
- **Então** aparecem até 8 cards de pneus aro 17 e o link "Ver todos os pneus aro 17"

**CA-21-03 · Bloco desconhecido**
- **Dado** uma resposta com um bloco `tipo: carrosselDeVideos`
- **Quando** o adaptador a lê
- **Então** esse bloco fica de fora e os outros aparecem

**CA-21-04 · Fora do índice**
- **Dado** `indexavel: false`
- **Quando** leio o HTML e o `sitemap.xml`
- **Então** o `robots` tem `noindex`, a canônica é `/lp/modelo` e o sitemap não tem `/lp/`

**CA-21-05 · 404 e erro**
- **Dado** `/lp/isto-nao-existe` ou a API fora do ar
- **Quando** abro a página
- **Então** a primeira responde 404; a segunda mostra "Tentar de novo", que traz a página de volta

## 4. Contratos

| Endpoint | Schema | Usado para |
|---|---|---|
| `GET /paginas/{slug}` | `PaginaEmBlocos`, `BlocoDaPagina` (proposta P5) | Título, SEO e blocos da LP |
| `GET /produtos?categoria=` | `ListaDeProdutos` (existe) | Bloco `vitrine` |
| `GET /navegacao`, `GET /lojas`, `GET /avaliacoes/resumo`, `GET /busca/medidas` | (existem) | Marcas e contato, lojas, avaliações, busca |

## 5. Estados de tela

| Bloco | Carregando | Sucesso | Vazio | Erro |
|---|---|---|---|---|
| Página | (no servidor) | Os blocos | — | Estado de erro com "Tentar de novo" |
| Vitrine | 8 esqueletos | Até 8 cards | A seção some | Mensagem e "Tentar de novo" |
| Lojas | 5 esqueletos | Cartões | A seção some | A seção some |
| Avaliações | 2 esqueletos | Faixa | A seção some | A seção some |

## 6. Regras de marca, acessibilidade e SEO do módulo

- Só componentes, tokens e classes `ts-*` que já existem; nenhuma cor literal; o verde só no Comprar
  do card (ADR 0006). WhatsApp com a variante `whatsapp`.
- Um H1; cada seção com H2 (os benefícios ganham o H2 do título do bloco antes dos H3).
- Imagens com `width`, `height` e `alt`; fora da primeira dobra, `lazy`; o vídeo só carrega ao toque.

## 7. Fora do escopo

- O conteúdo definitivo (liveSEO e TireShop) e outras LPs além da `modelo`.
- Pôr no sitemap as LPs indexáveis: precisa de um endpoint que liste as páginas (Pendências).
- Blocos de tipos novos (vídeo solto, contador, formulário): cada um entra com task.
