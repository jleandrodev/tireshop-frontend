# Blog (PROPOSTA ao backend)

Schemas: `PaginaDoBlog`, `PaginaDeArtigos`, `Artigo`, `Autor`, `CategoriaDoBlog`,
`AvaliacoesDoArtigo`, `EnvioDeAvaliacao`, `SitemapDoBlog`.

Tudo aqui é proposta: o blog atual é parte do site antigo e não tem API. Dúvidas D17 a D19 do PRD.

| Endpoint | Tela | Exemplo |
|---|---|---|
| `GET /blog` | `/blog` | [blog.json](../examples/blog.json) |
| `GET /blog/artigos?categoria&autor&pagina&porPagina` | Listas da home, da categoria e do autor | [blog-artigos.json](../examples/blog-artigos.json) |
| `GET /blog/artigos/{slug}` | `/blog/<slug>` | [blog-artigo.json](../examples/blog-artigo.json) |
| `GET /blog/artigos/{slug}/avaliacoes?pagina` | Artigo | [blog-avaliacoes.json](../examples/blog-avaliacoes.json) |
| `POST /blog/artigos/{slug}/avaliacoes` | Artigo | [requisição](../examples/blog-avaliacao.requisicao.json), [resposta](../examples/blog-avaliacao.json) |
| `GET /blog/categorias`, `GET /blog/categorias/{slug}` | `/blog/categoria/<slug>` | [lista](../examples/blog-categorias.json), [uma](../examples/blog-categoria.json) |
| `GET /blog/autores`, `GET /blog/autores/{slug}` | `/blog/autores`, `/blog/autor/<slug>` | [lista](../examples/blog-autores.json), [um](../examples/blog-autor.json) |
| `GET /blog/sitemap` | `sitemap.xml` | [blog-sitemap.json](../examples/blog-sitemap.json) |

## Regras

- **Slugs** em minúsculas, os mesmos das URLs atuais. `categoria`, `autores` e `autor` são
  reservados: não podem ser slug de artigo.
- **Corpo** em blocos (os mesmos das políticas, mais `imagem`), com títulos a partir do nível 2.
  O HTML de cada bloco segue a lista branca do shared kernel.
- **`autor.tipo`** é `pessoa` ou `organizacao`; muda o dado estruturado.
- **Listas** vêm do artigo mais novo para o mais antigo. Categoria ou autor sem artigos: 200 com
  lista vazia.
- **Erros:** 404 em `{slug}` que não existe.

## Avaliações

- O `GET` devolve só as aprovadas, da mais nova para a mais antiga, 5 por página. O e-mail de quem
  enviou **nunca** é devolvido.
- `ilustrativo: true` marca dado de exemplo: o frontend mostra, mas não publica como dado
  estruturado. A API real responde `false`.
- O `POST` não exige conta. Responde **202** com `{ "mensagem" }`: a avaliação vai para moderação.
  422 por campo; 429 quando o limite de envios estourar (a frase vem em `title`).
- Moderação, proteção contra robôs, limite de envios, guarda do e-mail e LGPD são do backend (D19).
  O formulário tem um campo-isca; envio com ele preenchido não sai do navegador.
