# Spec 16 — Blog

| | |
|---|---|
| Marco | M8 |
| Contexto do domínio | [Blog](../../docs/domain/blog.md) e o [shared kernel](../../docs/domain/shared-kernel.md) |
| Telas do protótipo | Sem protótipo. Wireframes P27 a P31 (`blog.html`, `blog-categoria.html`, `blog-artigo.html`, `blog-autor.html`); a lista de autores, as notas e os comentários não têm wireframe |
| ADRs que se aplicam | 0002, 0003, 0004, 0008, 0010, 0011 |
| Depende de | Módulos 00 a 15 |

## 1. Objetivo

O blog, que hoje vive em `/Blog` no site atual, passa a ser parte da aplicação em `/blog`: home,
categorias, artigos, autores, com avaliação dos leitores, os dados estruturados que o buscador lê e as
URLs antigas redirecionadas.

## 2. Requisitos

| Id | Requisito | RF do PRD |
|---|---|---|
| REQ-16-01 | `/blog` tem H1, introdução com "Ler mais" (só na primeira página: [REQ-18-04](../18-blog-geo/spec.md)), artigo em destaque, artigos recentes paginados, categorias, mais lidos, autores e a chamada para a busca de pneus. | RF-24, RNF-01, RNF-06 |
| REQ-16-02 | `/blog/categoria/<slug>` tem H1, introdução, grade paginada, as outras categorias, estado vazio e 404. | RF-24, RNF-01, RNF-06 |
| REQ-16-03 | `/blog/<slug>` tem migalhas, H1, autor, datas, tempo de leitura, resumo ([REQ-18-01](../18-blog-geo/spec.md)), capa, sumário (posição em [REQ-18-03](../18-blog-geo/spec.md)), corpo, card do autor, pneus citados, artigos relacionados e a chamada para a busca. | RF-24, RNF-01, RNF-02 |
| REQ-16-04 | `/blog/autores` lista os autores; `/blog/autor/<slug>` mostra o perfil e os artigos dele. | RF-25, RNF-01 |
| REQ-16-05 | O artigo mostra a nota média e os comentários aprovados; o visitante envia nome, e-mail, nota de 1 a 5 e comentário opcional, que passa por moderação; links e envio apressado são recusados ([REQ-18-05](../18-blog-geo/spec.md)). | RF-26, RNF-06, RNF-08 |
| REQ-16-06 | As páginas do blog têm metadados e JSON-LD, e entram no sitemap. A marcação só descreve o que está na página, e nota ilustrativa não é marcada. | RF-27, RNF-01 |
| REQ-16-07 | As URLs do blog atual respondem 301 para as novas, mantendo a consulta. | RF-27, RNF-01 |
| REQ-16-08 | O menu, o rodapé, a Home e a página 404 levam ao blog novo, na mesma aba. | RF-24, RF-17, RF-01 |

## 3. Critérios de aceite

**CA-16-01 · Home do blog**
- **Dado** `/blog`
- **Quando** a página abre
- **Então** vejo um único H1, o artigo em destaque, os recentes, as categorias e os autores

**CA-16-02 · Categoria**
- **Dado** `/blog/categoria/pneus`
- **Quando** a página abre
- **Então** vejo o H1 da categoria, as migalhas "Home › Blog › Pneus" e só artigos dela

**CA-16-03 · Artigo**
- **Dado** a página de um artigo
- **Quando** toco num item do sumário
- **Então** a página vai à seção, e o card do autor leva à página dele

**CA-16-04 · Avaliar**
- **Dado** o formulário do artigo, preenchido com nome, e-mail e nota
- **Quando** envio
- **Então** leio que a avaliação vai passar por moderação, e nada fica no armazenamento do navegador

**CA-16-05 · Campos inválidos**
- **Dado** o formulário sem nota
- **Quando** envio
- **Então** o erro aparece junto do campo e nada é enviado

**CA-16-06 · Dados estruturados**
- **Dado** o HTML do servidor de um artigo
- **Quando** leio o JSON-LD
- **Então** há `BlogPosting` com autor e datas e `BreadcrumbList`

**CA-16-07 · URL antiga**
- **Dado** `/Blog/<slug>?utm_source=x`
- **Quando** o servidor responde
- **Então** é 301 para `/blog/<slug>?utm_source=x`

**CA-16-08 · Links**
- **Dado** o menu, o rodapé ou a Home
- **Quando** toco num link do blog
- **Então** chego a `/blog`, na mesma aba

## 4. Contratos

Todos são **propostas** ao backend. Ver [endpoints/blog.md](../../docs/api/endpoints/blog.md).

| Endpoint | Schema | Usado para |
|---|---|---|
| `GET /blog` | `PaginaDoBlog` | Home do blog |
| `GET /blog/artigos` | `PaginaDeArtigos` | Listas: recentes, categoria, autor |
| `GET /blog/artigos/{slug}` | `Artigo` | Artigo |
| `GET /blog/artigos/{slug}/avaliacoes` | `AvaliacoesDoArtigo` | Notas e comentários |
| `POST /blog/artigos/{slug}/avaliacoes` | `EnvioDeAvaliacao` → `Confirmacao` | Envio para moderação |
| `GET /blog/categorias`, `GET /blog/categorias/{slug}` | `CategoriaDoBlog` | Categorias |
| `GET /blog/autores`, `GET /blog/autores/{slug}` | `Autor` | Autores |
| `GET /blog/sitemap` | `SitemapDoBlog` | `sitemap.xml` |

## 5. Estados de tela

| Bloco | Carregando | Sucesso | Vazio | Erro |
|---|---|---|---|---|
| Home, categoria e autor | Esqueleto na troca de página | Grade | "Ainda não há artigos aqui" | "Tentar de novo" |
| Artigo | No servidor, não há | Texto | — (artigo inexistente é 404) | "Tentar de novo" |
| Avaliações do artigo | Esqueleto | Resumo e lista | Convite para ser o primeiro | O bloco avisa; o artigo continua |
| Formulário | Botão ocupado | Aviso de moderação | — | Mensagem no formulário, com o que foi digitado |

## 6. Regras de marca, acessibilidade e SEO do módulo

- Um H1 por página; os títulos do corpo começam em H2.
- A nota é um grupo de opções com nome por estrela, usável por teclado.
- O Google não mostra estrelas em resultado de artigo (retorno LS11): a marcação vai, o destaque não
  se promete, e o artigo não é marcado como `Product`.
- Verde só no que segue, compra ou confirma (enviar a avaliação, comprar o pneu citado).

## 7. Fora do escopo

- Painel de redação e de moderação.
- Resposta a comentário, curtida, busca dentro do blog e newsletter própria do blog.
- A migração dos artigos do site atual para a API (dúvida D18).
