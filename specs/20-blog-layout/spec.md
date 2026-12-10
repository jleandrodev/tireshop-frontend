# Spec 20 — Blog: layout a partir das referências, com barra lateral e conteúdo real

| | |
|---|---|
| Marco | M10 |
| Contexto do domínio | [Blog](../../docs/domain/blog.md) e o [shared kernel](../../docs/domain/shared-kernel.md) |
| Telas do protótipo | Sem protótipo. Referências de estrutura enviadas pelo cliente em 09/12 (Blog da Obramax: home, categoria, artigo e autor); muda as telas dos módulos [16](../16-blog/spec.md) e [18](../18-blog-geo/spec.md) |
| ADRs que se aplicam | 0002, 0003, 0004, 0006, 0011, 0014 |
| Depende de | Módulos 16 e 18 |

## 1. Objetivo

O cliente reprovou o layout do blog (uma coluna de cards simples, sem barra lateral e sem abertura) e
mandou quatro referências. Este módulo copia a **estrutura** delas na identidade da TireShop (amarelo,
preto e branco, só por tokens): abertura com o destaque, blocos por categoria, barra lateral com
busca, chamada para a loja e categorias, mosaico na categoria, abertura dividida e coluna lateral fixa
no artigo. A home fica mais curta que a referência, como pedido. O mock passa a ter os artigos reais
do blog atual (títulos, textos e imagens), para as grades ficarem cheias como no blog de verdade.

Os requisitos dos módulos 16 e 18 continuam valendo: um H1, HTML do servidor, resumo antes do sumário
e do primeiro H2, texto da home só na primeira página, avaliações moderadas, JSON-LD sem mudança.

## 2. Requisitos

| Id | Requisito | RF do PRD |
|---|---|---|
| REQ-20-01 | O mock do blog tem pelo menos 20 artigos reais do blog atual (título, categoria, data, autor, capa, resumo e corpo saneado), com capas locais em webp, nas 6 categorias; a lista filtra e pagina sobre eles. | RF-24, RNF-01 |
| REQ-20-02 | `GET /blog/artigos` aceita `busca` (proposta P3): a caixa "Buscar no blog" da barra lateral envia `/blog?busca=<termo>`, sem JavaScript, e a home lista os resultados paginados, com o termo no título da lista. | RF-24, RNF-05 |
| REQ-20-03 | `CategoriaResumida` aceita `total` opcional (proposta P4): a lista de categorias da barra lateral mostra a contagem quando vem, e nada quando falta. | RF-24, RNF-05 |
| REQ-20-04 | A home do blog tem, nesta ordem: abertura com o destaque (categoria, título, resumo, autor, data e "Ler artigo"); H1 e texto de apresentação; "Mais lidos" (um grande e uma lista com miniaturas); "Explore por categoria" em ícones; duas seções de categoria com 3 cards e "Ver todos"; a faixa "Encontre o pneu certo"; e os artigos recentes paginados ao lado da barra lateral. Da página 2 em diante, e na busca, só o H1, a lista e a barra lateral. | RF-24, RNF-01 |
| REQ-20-05 | A categoria tem migalhas, selo "Categoria", H1, linha de apoio e "N artigos publicados"; um mosaico (1 grande e 2) na primeira página; "Últimos artigos" em grade ao lado da barra lateral (busca, chamada para a loja, categorias com a atual marcada); paginação; e "Tudo sobre <categoria>" com a introdução. | RF-24, RNF-01 |
| REQ-20-06 | O artigo tem abertura dividida (capa e painel escuro com categoria, H1, resumo do card, autor, datas e leitura), migalhas, e duas colunas: o texto (resumo, sumário, corpo, pneus citados, compartilhar, autor, avaliações e "Leia também") e a barra lateral fixa ao rolar no computador (busca, chamada para a loja, categorias e relacionados com miniatura). | RF-24, RF-26, RNF-01 |
| REQ-20-07 | O autor tem faixa clara com avatar, selo "Autor", H1, bio e "N artigos publicados", e "Últimos artigos" ao lado da barra lateral; a lista de autores usa a mesma faixa e cards de autor, com a barra lateral. | RF-25, RNF-01 |
| REQ-20-08 | No celular, a barra lateral vem depois do conteúdo, as aberturas empilham, os cards ficam em uma coluna, os ícones de categoria rolam na horizontal e o sumário continua recolhível; nos dois tamanhos, um H1, alvos de 44 px, nenhuma rolagem horizontal e o axe sem violações. | RNF-01, RNF-02, RNF-04 |

## 3. Critérios de aceite

**CA-20-01 · Conteúdo real**
- **Dado** o mock do blog
- **Quando** leio `GET /blog/artigos?porPagina=48`
- **Então** há pelo menos 20 artigos reais, das 6 categorias, cada um com capa local

**CA-20-02 · Busca**
- **Dado** a barra lateral de `/blog`
- **Quando** busco "calibragem"
- **Então** chego a `/blog?busca=calibragem`, a lista mostra só artigos com o termo, e a abertura e os blocos da primeira página somem

**CA-20-03 · Contagem**
- **Dado** a barra lateral da categoria `pneus`
- **Quando** a página abre
- **Então** cada categoria mostra o número de artigos, e "Pneus" está marcada como a atual

**CA-20-04 · Home**
- **Dado** `/blog`
- **Quando** a página abre no computador
- **Então** vejo a abertura do destaque, o H1, "Mais lidos", as categorias em ícones, as seções de categoria e a barra lateral ao lado dos recentes

**CA-20-05 · Categoria**
- **Dado** `/blog/categoria/pneus`
- **Quando** a página abre
- **Então** vejo o selo, o H1, "N artigos publicados", o mosaico, a grade com a barra lateral e "Tudo sobre Pneus"

**CA-20-06 · Artigo**
- **Dado** `/blog/pneu-ressecado` no computador
- **Quando** rolo até o meio do texto
- **Então** a barra lateral continua à vista, ao lado do texto

**CA-20-07 · Autor**
- **Dado** `/blog/autor/tireshop`
- **Quando** a página abre
- **Então** vejo o selo "Autor", o H1 "TireShop", a contagem de artigos e a grade com a barra lateral

**CA-20-08 · Celular**
- **Dado** qualquer página do blog em 390 px
- **Quando** a página abre
- **Então** a barra lateral está depois do conteúdo principal, sem rolagem horizontal

## 4. Contratos

Todos são **propostas** ao backend. Ver [endpoints/blog.md](../../docs/api/endpoints/blog.md) e
[pendencias.md](../../docs/pendencias.md), "Propostas ao backend".

| Endpoint | Mudança | Schema |
|---|---|---|
| `GET /blog/artigos` | Parâmetro opcional `busca` (texto, até 80 caracteres): só artigos com o termo no título ou no resumo (P3) | `PaginaDeArtigos` |
| `GET /blog`, `GET /blog/categorias` | Campo opcional `total` (inteiro, ≥ 0) em `CategoriaResumida` (P4) | `CategoriaResumida` |

## 5. Decisões

- **Estrutura, não marca.** O laranja e o azul da referência viram amarelo (`--ts-brand`) e preto
  (`--ts-ink`); o amarelo nunca é texto sobre branco (selos e botões são amarelo com texto preto).
  O verde continua só em comprar e confirmar.
- **Home mais curta.** Sai o que a TireShop não tem ou não pediu: a vitrine de vídeos ("Max Ensina"),
  os produtos citados, banners duplos, a newsletter do blog e o FAQ da home. "Em destaque" da
  referência vira "Mais lidos", porque é o que a API já entrega (`maisLidos`); a abertura é o
  `destaque`.
- **Tempo de leitura nos cards.** O resumo de artigo não traz o corpo; o card mostra autor e data, e
  o tempo de leitura fica no artigo, onde já existe. Pedir `minutosDeLeitura` ao backend só se o
  cliente sentir falta.
- **"Anterior/seguinte".** O artigo não sabe quem vem antes ou depois; a navegação no fim do texto
  usa os relacionados ("Leia também"), que a API já manda.
- **Assuntos em alta.** Não há etiquetas no contrato; a barra lateral fica com busca, chamada para a
  loja, categorias e relacionados.
- **Sem JavaScript.** A busca é um formulário `GET` para `/blog`; a barra lateral fixa é `position:
  sticky`; os ícones de categoria rolam com `overflow-x`.

## 6. Fora do escopo

- Newsletter própria do blog, vitrine de vídeos e etiquetas: não existem no contrato.
- Busca com relevância ou sugestão: o backend decide como casa o termo.
