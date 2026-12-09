# Contexto: Blog (suporte)

Publicar artigos, dizer quem os escreveu e colher a avaliação de quem leu.

**Dentro:** artigos, categorias do blog, autores, nota e comentário do leitor.
**Fora:** redação, moderação e migração do conteúdo (backend); produtos (Catálogo, que o artigo só cita);
textos editoriais do resto do site (Conteúdo).

## Modelo

| Tipo | Campos principais | Regra |
|---|---|---|
| `ArtigoResumo` | `slug`, `titulo`, `resumo`, `categoria`, `autor`, `publicadoEm`, `imagem` | É o que as listas mostram. |
| `Artigo` | o resumo, `linhaDeApoio`, `resumoDoTexto`, `atualizadoEm`, `corpo: BlocoDeTexto[]`, `produtosRelacionados: ProdutoResumo[]`, `relacionados: ArtigoResumo[]`, `seo` | Os títulos do corpo começam no nível 2. |
| `Autor` | `slug`, `nome`, `tipo` (pessoa ou organização), `credencial`, `bio`, `foto`, `totalDeArtigos` | Credencial, bio e foto podem faltar. |
| `PaginaDoBlog` | `titulo`, `introducao` (HTML seguro), destaque, mais lidos, categorias, autores, `seo` | `introducao` é o texto de apresentação editável; só a primeira página da listagem o mostra. |
| `CategoriaDoBlog` | `slug`, `nome`, `introducaoHtml`, `seo` | |
| `AvaliacaoDoArtigo` | `id`, `nome`, `nota`, `comentario`, `publicadoEm` | Só as aprovadas chegam. O e-mail de quem enviou nunca volta. |
| `ResumoDasAvaliacoes` | `media`, `total`, `totalComentarios` | Sem avaliação, não há média. |

Comportamentos com regra (funções puras):

- `sumarioDe(corpo)`: os títulos de nível 2, cada um com uma âncora única, na ordem do texto.
- `dividirCorpoNaIntroducao(corpo)`: separa os blocos antes do primeiro título de nível 2 (a introdução)
  do resto. Com `resumoDoTexto`, o sumário vem depois do resumo; sem ele, entre a introdução e o resto.
- `minutosDeLeitura(corpo)`: palavras do texto a 200 por minuto, no mínimo 1.
- `criarEnvioDeAvaliacao(entrada)`: nome com 2 letras ou mais, e-mail válido, nota inteira de 1 a 5,
  comentário em branco vira `null`. Recusa link (`temLink`: `http://`, `https://`, `www.` e domínio solto)
  no nome e no comentário. Só com o resto certo, recusa o envio com menos de 3 s desde que o formulário
  abriu (`faltaParaEnviar`, erro `geral`). Devolve o erro de cada campo e, no envio, `website` vazio (a
  isca) e `renderizadoEm`.

`resumoDoTexto` (2 a 3 frases, texto simples, ou `null`) é diferente de `resumo`, o texto do card.

Erros: `ArtigoNaoEncontrado` e os do kernel (`ErroDeRede`, `ErroDeContrato`).

## Casos de uso

| Caso de uso | Saída | Tela |
|---|---|---|
| `obterPaginaDoBlog` | `PaginaDoBlog` | Home do blog |
| `listarArtigos(filtro)` | `PaginaDeArtigos` | Recentes, categoria, autor |
| `obterArtigo(slug)` | `Artigo` | Artigo |
| `obterCategoria(slug)`, `listarCategorias` | `PaginaDoBlog` | `titulo`, `introducao` (HTML seguro), destaque, mais lidos, categorias, autores, `seo` | `introducao` é o texto de apresentação editável; só a primeira página da listagem o mostra. |
| `CategoriaDoBlog` | Categoria |
| `obterAutor(slug)`, `listarAutores` | `Autor` | Autores e autor |
| `listarAvaliacoesDoArtigo(slug, pagina)` | resumo e página | Artigo |
| `avaliarArtigo(slug, entrada)` | confirmação de que vai para moderação | Artigo |

## Portas

`BlogRepository` (leitura) e `AvaliacoesDoArtigoGateway` (lista e envio).

## Telas

`/blog`, `/blog/categoria/<slug>`, `/blog/<slug>`, `/blog/autores`, `/blog/autor/<slug>`. Os slugs
`categoria`, `autores` e `autor` são reservados: nenhum artigo pode usá-los.

## Dúvidas

D17 (nome do blog e autores), D18 (formato do corpo e migração) e D19 (moderação, anti-spam e LGPD).
