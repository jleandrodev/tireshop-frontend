# Blog (PROPOSTA ao backend)

Schemas: `PaginaDoBlog`, `PaginaDeArtigos`, `Artigo`, `Autor`, `CategoriaDoBlog`,
`AvaliacoesDoArtigo`, `EnvioDeAvaliacao`, `SitemapDoBlog`.

Tudo aqui é proposta: o blog atual é parte do site antigo e não tem API. Dúvidas D17 a D19 do PRD.

| Endpoint | Tela | Exemplo |
|---|---|---|
| `GET /blog` | `/blog` | [blog.json](../examples/blog.json) |
| `GET /blog/artigos?categoria&autor&busca&pagina&porPagina` | Listas da home, da categoria e do autor; a busca do blog (`busca`) | [blog-artigos.json](../examples/blog-artigos.json), [busca](../examples/blog-artigos-busca.json) |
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
- O `POST` não exige conta. Responde **202** com `{ "mensagem" }`: a avaliação vai para moderação
  (a frase diz que ela só aparece depois de passar pela moderação).
  422 por campo; 429 quando o limite de envios estourar (a frase vem em `title`).
- Moderação, proteção contra robôs, limite de envios, guarda do e-mail e LGPD são do backend (D19).
  O formulário tem um campo-isca; envio com ele preenchido não sai do navegador.
- **Sem links** (PROPOSTA, GEO 2): `nome` e `comentario` com `http://`, `https://`, `www.` ou domínio
  solto (`algo.com`, `algo.com.br`) recebem 422 no campo, com frase pronta em `erros[].mensagem`. O
  frontend já confere antes de enviar; o backend precisa conferir de novo.
- **Antispam sem serviço externo** (PROPOSTA, GEO 2): o corpo leva `website`, a isca, sempre vazia
  (invisível para pessoas e leitores de tela); se vier preenchida, responda **202 como se tivesse
  aceito** e descarte. `renderizadoEm` (ISO 8601) diz quando o formulário apareceu; com menos de 3 s
  até o envio, 422 com `erros: [{ campo: "geral", mensagem }]`. reCAPTCHA ou Turnstile ficam como
  pendência do cliente (D19).
- **Exibição no HTML:** a nota média e as avaliações aprovadas vêm do `GET` e saem no HTML do servidor
  do artigo, sem depender de JavaScript.

## Resumo do texto e texto da home (PROPOSTA, GEO 1 e 4)

- **`Artigo.resumoDoTexto`** (string ou `null`, obrigatório no corpo): 2 a 3 frases em texto simples,
  campo do painel do blog. A página o mostra abaixo da linha de autor e datas, antes do primeiro H2;
  `null` ou vazio, nada é mostrado. **Não é o `resumo`**, que continua sendo o texto curto do card nas
  listas e não muda.
- **`PaginaDoBlog.introducaoHtml`** continua sendo o texto de apresentação, editável no painel (HTML da
  lista branca, sem H1; links internos para as principais categorias de pneus). A home só o mostra na
  primeira página da listagem; o HTML sai completo, mesmo recolhido por "Ler mais".
- **Sumário:** não é campo da API. Sai dos H2 do corpo; com `resumoDoTexto` vem logo depois dele, sem
  resumo vem depois da introdução (os blocos antes do primeiro H2).

- **Busca (`busca`, proposta P3, módulo 20):** texto de até 80 caracteres; só os artigos com o termo
  no título ou no resumo, sem distinguir acento e caixa (o mock faz assim; o backend pode buscar no
  corpo também). A página de resultado é a home do blog com `?busca=`; o termo em branco não vai.
- **Contagem por categoria (`CategoriaResumida.total`, proposta P4, módulo 20):** opcional, inteiro
  ≥ 0, em `GET /blog` e `GET /blog/categorias`: os artigos publicados na categoria. Sem o campo, a
  barra lateral mostra a categoria sem número.

## Histórico

- **2026-12-09, módulo 20 (layout novo do blog):** parâmetro `busca` em `GET /blog/artigos` (P3) e
  `CategoriaResumida.total` opcional (P4). Só acrescentam; propostas ao backend. Os exemplos passam a
  ter 25 artigos reais do blog atual; a lista do frontend pede 9 por página.
- **2026-12-09, módulo 18 (solicitações de GEO da liveSEO):** novo `Artigo.resumoDoTexto`; novos
  `EnvioDeAvaliacao.website` e `EnvioDeAvaliacao.renderizadoEm` (obrigatórios no corpo do `POST`);
  novos 422 por `nome`, `comentario` (link) e `geral` (envio em menos de 3 s). Todos são propostas ao
  backend. `PaginaDoBlog.introducaoHtml` não muda de formato.
- **2026-12-04, módulo 16:** primeira proposta de `/blog/**`.
