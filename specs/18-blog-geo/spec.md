# Spec 18 — Blog: pedidos de GEO da liveSEO

| | |
|---|---|
| Marco | M10 |
| Contexto do domínio | [Blog](../../docs/domain/blog.md) e o [shared kernel](../../docs/domain/shared-kernel.md) |
| Telas do protótipo | Sem protótipo. Muda `/blog` e `/blog/<slug>` do módulo [16](../16-blog/spec.md) |
| ADRs que se aplicam | 0002, 0003, 0004, 0011 |
| Depende de | Módulos 00 a 17 |

## 1. Objetivo

A liveSEO (agência de SEO e GEO do cliente) pediu quatro mudanças no blog para que os mecanismos de
busca e as respostas geradas por IA leiam melhor cada artigo. Três já existiam em parte; esta spec
fecha o que faltava e registra as decisões. Todo contrato novo é **proposta** ao backend.

| Solicitação da liveSEO | O que já havia (módulo 16) | O que este módulo faz |
|---|---|---|
| 1. Campo de resumo dos textos, abaixo da data e antes do primeiro H2 | `resumo` do card, que é outra coisa | Campo novo `resumoDoTexto` só no artigo; a página o mostra |
| 2. Avaliações em posts, com moderação, antispam, bloqueio de links, nota média e avaliações no HTML | Nota, comentário, moderação (202), média e lista no HTML do servidor, campo-isca | Bloqueio de links, isca `website` e tempo mínimo, e o teste de que tudo sai no HTML do servidor |
| 3. Sumário a partir dos H2, com âncoras, depois do resumo ou da introdução | Sumário depois da capa | A posição passa a depender do resumo |
| 4. Texto na home do blog, abaixo do H1, só na primeira página, com links para categorias de pneus | `introducaoHtml` com "Ler mais", em todas as páginas | Só na primeira página; texto de exemplo com links internos |

## 2. Requisitos

| Id | Requisito | RF do PRD |
|---|---|---|
| REQ-18-01 | O artigo tem o campo opcional `resumoDoTexto` (texto simples, 2 a 3 frases, ou `null`), só no detalhe, em schema, domínio, mapper, OpenAPI, exemplo, mock e doc do endpoint. Não é o `resumo` do card. | RF-24, RNF-01 |
| REQ-18-02 | A página do artigo mostra o resumo logo abaixo da linha de autor e datas, antes do primeiro H2; sem resumo não renderiza nada. | RF-24, RNF-01 |
| REQ-18-03 | O sumário (só com 2 ou mais H2, âncoras únicas, links no HTML do servidor) vem logo depois do resumo, quando há; sem resumo, vem depois da introdução, isto é, dos blocos antes do primeiro H2. | RF-24, RNF-01, RNF-02 |
| REQ-18-04 | A home do blog mostra o texto de apresentação (`introducaoHtml`, editável na API) abaixo do H1 só na primeira página da listagem; o HTML sai completo no servidor, com links internos para as principais categorias de pneus, e os metadados e o JSON-LD não mudam. | RF-24, RF-27, RNF-01 |
| REQ-18-05 | O envio de avaliação recusa links no nome e no comentário (`http://`, `https://`, `www.` e domínio solto), com erro por campo; tem campo-isca `website` invisível e tempo mínimo de 3 s desde que o formulário abriu (`renderizadoEm`), sem serviço externo. | RF-26, RNF-08 |
| REQ-18-06 | A nota média e as avaliações aprovadas saem no HTML do servidor do artigo, sem depender de JavaScript, e a confirmação do envio diz que a avaliação passa por moderação antes de aparecer. | RF-26, RNF-01, RNF-06 |

## 3. Critérios de aceite

**CA-18-01 · Resumo**
- **Dado** o artigo `pneu-ressecado`, que tem `resumoDoTexto`
- **Quando** leio o HTML do servidor
- **Então** o resumo vem depois de "Publicado em", antes do sumário e do primeiro H2, uma vez só

**CA-18-02 · Sem resumo**
- **Dado** um artigo com `resumoDoTexto: null`
- **Quando** a página abre
- **Então** não há caixa nem marcação de resumo, e o sumário vem depois da introdução e antes do primeiro H2

**CA-18-03 · Sumário**
- **Dado** o HTML do servidor de um artigo com 2 ou mais H2
- **Quando** leio o sumário
- **Então** há um link âncora único para cada H2, e cada âncora existe no corpo

**CA-18-04 · Avaliações no HTML**
- **Dado** o HTML do servidor de `pneu-ressecado`
- **Quando** leio a seção de avaliações
- **Então** estão a nota média, os nomes e os comentários aprovados

**CA-18-05 · Texto da home do blog**
- **Dado** `/blog` e `/blog?pagina=1`
- **Quando** leio o HTML do servidor
- **Então** o texto de apresentação está completo, com os links para as categorias; em `/blog?pagina=2` só há o H1 e a lista

**CA-18-06 · Link no comentário**
- **Dado** o formulário com um endereço de site no comentário
- **Quando** envio
- **Então** o erro aparece junto do campo e nada é enviado

**CA-18-07 · Envio apressado**
- **Dado** o formulário preenchido há menos de 3 segundos
- **Quando** envio
- **Então** leio que é preciso esperar alguns segundos e nada é enviado

## 4. Contratos

Todos são **propostas** ao backend. Ver [endpoints/blog.md](../../docs/api/endpoints/blog.md).

| Endpoint | Mudança | Schema |
|---|---|---|
| `GET /blog/artigos/{slug}` | Campo `resumoDoTexto` (string ou `null`), obrigatório e anulável | `Artigo` |
| `GET /blog` | Nenhuma no formato; `introducaoHtml` vira o texto de apresentação editável | `PaginaDoBlog` |
| `POST /blog/artigos/{slug}/avaliacoes` | Campos `website` (isca, sempre vazio) e `renderizadoEm` (data e hora); 422 com `nome`, `comentario` ou `geral` | `EnvioDeAvaliacao` |

## 5. Decisões

- **`resumoDoTexto`, não `resumo`.** `resumo` já é o texto do card nas listas; reaproveitá-lo misturaria
  dois usos. O campo novo só existe no detalhe.
- **Resumo no cabeçalho.** Fica dentro do `header` do artigo, logo depois da linha de autor e datas; a
  capa vem depois. O HTML tem data, resumo, sumário e corpo nessa ordem.
- **O sumário divide o corpo.** `dividirCorpoNaIntroducao` (função pura) separa os blocos antes do
  primeiro H2 do resto; a página renderiza introdução, sumário e resto. Com resumo, a introdução fica
  vazia e o sumário vem antes do corpo inteiro.
- **Bloqueio de links no domínio e no mock.** Mesma função (`temLink`), sem imports, usada por
  `criarEnvioDeAvaliacao` e pelo mock. Domínio solto só com as terminações mais comuns, para não
  recusar "Gostei.Recomendo" nem "R$ 1.200".
- **Isca e tempo mínimo.** `website` fica fora da tela, com `tabindex="-1"` e `aria-hidden`; o
  frontend não envia se vier preenchido e responde como se tivesse enviado. O tempo mínimo (3 s) é
  conferido no domínio (erro `geral`) e de novo no mock, com `renderizadoEm`. O mock, com a isca
  preenchida, responde 202 sem publicar.
- **reCAPTCHA ou Turnstile** ficam como pendência do cliente (D19): são serviço externo e dependem de
  consentimento.
- **Texto da home.** O exemplo do blog tem 2 parágrafos com links para `/c/pneus-para-carros` e
  `/c/carros-aro-17` (as páginas de categoria que existem) e para as categorias de SUV e pick-up,
  caminhão e agrícola, que hoje só existem na loja atual e seguem o endereço do menu.

## 6. Fora do escopo

- O painel do blog (campo de resumo, texto da home, moderação): é do backend.
- A migração dos resumos existentes para `resumoDoTexto` e o preenchimento dos faltantes: é da
  liveSEO, no painel. O exemplo de `pneu-ressecado` mostra o resultado esperado.
- Marcação de `Review` ou `aggregateRating` no JSON-LD: continua como no módulo 16 (nota de exemplo
  não é marcada).
