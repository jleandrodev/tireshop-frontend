# Tasks 20 — Blog: layout a partir das referências, com barra lateral e conteúdo real

Spec: [spec.md](spec.md). Ciclo e portões: [../README.md](../README.md).

---

### [x] T-2001 · O mock do blog tem os artigos reais do blog atual · 2026-12-09

- **Requisito:** REQ-20-01
- **Camada:** mock
- **Teste primeiro:** `server/utils/mock-blog.spec.ts`
- **Pronto quando:** CA-20-01; `_base/blog.json` com 25 artigos (os 8 de antes e 17 novos das páginas 1 e 2 do blog atual), capas e imagens do corpo em `public/img/blog/`, bio real do autor, 5 mais lidos; `mocks:sincronizar` em dia.
- **Arquivos:** `docs/api/examples/_base/blog.json`, `docs/api/examples/blog-*.json`, `mocks/fixtures/`, `public/img/blog/`, `server/utils/mock-blog.ts`
- **Depende de:** T-1808
- **Decisões:** a captura é `tools/blog/fetch_blog.py`, no repositório de discovery (diretório temporário vazio, `python3 -I`, HTML por lista branca). O site não publica `og:image`: a capa é a primeira imagem do artigo, a mesma da listagem. Os artigos que já estavam na base ficam como estavam (os testes dos módulos 16 e 18 dependem deles); os novos trazem o "Resumo do conteúdo" do site como `resumoDoTexto`. Até 3 imagens do corpo viram blocos `imagem`; tabelas ficam de fora (o corpo do contrato não tem tabela). Os exemplos `blog-*.json` saem da própria base do mock.

### [x] T-2002 · A lista de artigos aceita busca · 2026-12-09

- **Requisito:** REQ-20-02
- **Camada:** adaptador
- **Teste primeiro:** `layers/blog/adapters/http/http-blog-repository.spec.ts`
- **Pronto quando:** `FiltroDeArtigos.busca` vai como `busca=` (aparado; vazio não vai); o mock casa o termo no título e no resumo, sem acento e sem caixa; `openapi.yaml`, `blog-artigos-busca.json`, `_inventario.ts`, `endpoints/blog.md` e a proposta P3 em `docs/pendencias.md`.
- **Arquivos:** `layers/blog/domain/portas.ts`, `layers/blog/application/ler-o-blog.ts`, `layers/blog/adapters/http/`, `server/utils/mock-blog.ts`, `docs/api/`, `tests/contract/_inventario.ts`, `docs/pendencias.md`
- **Depende de:** T-2001
- **Decisões:** o termo passa de 80 caracteres é cortado no caso de uso; `buscaDaConsulta` lê `?busca=` como `paginaDaConsulta` lê a página.

### [x] T-2003 · A categoria pode trazer o total de artigos · 2026-12-09

- **Requisito:** REQ-20-03
- **Camada:** adaptador
- **Teste primeiro:** `layers/blog/adapters/http/http-blog-repository.spec.ts`
- **Pronto quando:** `CategoriaResumida.total` opcional em Zod, domínio, mapper (sem o campo, ele fica de fora e a tela não mostra número), OpenAPI, exemplos e mock; proposta P4 em `docs/pendencias.md`.
- **Arquivos:** `layers/blog/`, `docs/api/`, `server/utils/mock-blog.ts`, `docs/pendencias.md`
- **Depende de:** T-2001

### [x] T-2004 · O card de artigo tem selo, rodapé e as variantes sobreposta e compacta · 2026-12-09

- **Requisito:** REQ-20-04, REQ-20-05
- **Camada:** ui
- **Teste primeiro:** `layers/blog/ui/components/CardArtigo.spec.ts`
- **Pronto quando:** selo da categoria sobre a capa; rodapé com autor e data; `variante="sobreposta"` (título sobre a capa, com véu) e `variante="compacta"` (miniatura ao lado); os links continuam na ordem categoria, artigo e autor.
- **Arquivos:** `layers/blog/ui/components/CardArtigo.vue`, `app/assets/css/blog.css`
- **Depende de:** T-2001

### [x] T-2005 · A barra lateral do blog · 2026-12-09

- **Requisito:** REQ-20-02, REQ-20-03, REQ-20-06
- **Camada:** ui
- **Teste primeiro:** `layers/blog/ui/components/BarraLateralDoBlog.spec.ts`
- **Pronto quando:** `BuscaNoBlog` é um `form` GET para `/blog` com `busca`; `BarraLateralDoBlog` monta busca, chamada para a loja, categorias (com total quando vem e a atual marcada), mais lidos ou relacionados com miniatura e autores, cada bloco só quando tem dado.
- **Arquivos:** `layers/blog/ui/components/`, `app/assets/css/blog.css`
- **Depende de:** T-2003, T-2004

### [x] T-2006 · Os blocos da home: abertura, mais lidos, ícones e seção de categoria · 2026-12-09

- **Requisito:** REQ-20-04, REQ-20-08
- **Camada:** ui
- **Teste primeiro:** `layers/blog/ui/components/BlocosDaHomeDoBlog.spec.ts`
- **Pronto quando:** `AberturaDoDestaque` (categoria, título, resumo, autor, data, "Ler artigo"), `DestaquesDoBlog` (1 sobreposto e até 4 compactos), `CategoriasEmIcones` (um ícone por categoria, ícone padrão para a desconhecida) e `SecaoDeCategoria` (3 cards e "Ver todos").
- **Arquivos:** `layers/blog/ui/components/`, `app/assets/icons/`, `app/assets/css/blog.css`
- **Depende de:** T-2004

### [x] T-2007 · A home do blog no layout novo · 2026-12-09

- **Requisito:** REQ-20-02, REQ-20-04, REQ-20-08
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/blog-layout.spec.ts`
- **Pronto quando:** CA-20-02 e CA-20-04; da página 2 em diante e na busca, só o H1, a lista e a barra lateral.
- **Arquivos:** `app/pages/blog/index.vue`, `layers/blog/ui/composables/use-artigos-paginados.ts`, `app/assets/css/blog.css`
- **Depende de:** T-2002, T-2005, T-2006

### [x] T-2008 · A categoria no layout novo · 2026-12-09

- **Requisito:** REQ-20-03, REQ-20-05, REQ-20-08
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/blog-layout.spec.ts`
- **Pronto quando:** CA-20-03 e CA-20-05.
- **Arquivos:** `app/pages/blog/categoria/[slug].vue`, `layers/blog/ui/components/CabecaDeListagem.vue`, `layers/blog/ui/components/MosaicoDaCategoria.vue`, `app/assets/css/blog.css`
- **Depende de:** T-2005

### [x] T-2009 · O artigo no layout novo · 2026-12-09

- **Requisito:** REQ-20-06, REQ-20-08
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/blog-layout.spec.ts`
- **Pronto quando:** CA-20-06; o resumo, o sumário e o corpo continuam na ordem do módulo 18; compartilhar por WhatsApp, Facebook e copiar o link; "Leia também" com os relacionados.
- **Arquivos:** `app/pages/blog/[slug].vue`, `layers/blog/ui/components/AberturaDoArtigo.vue`, `layers/blog/ui/components/CompartilharArtigo.vue`, `layers/blog/ui/components/NavegacaoEntreArtigos.vue`, `app/assets/css/blog.css`
- **Depende de:** T-2005

### [x] T-2010 · Autor e autores no layout novo · 2026-12-09

- **Requisito:** REQ-20-07, REQ-20-08
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/blog-layout.spec.ts`
- **Pronto quando:** CA-20-07.
- **Arquivos:** `app/pages/blog/autor/[slug].vue`, `app/pages/blog/autores.vue`, `app/assets/css/blog.css`
- **Depende de:** T-2005, T-2008

### [x] T-2011 · O blog novo funciona de ponta a ponta nos dois tamanhos · 2026-12-09

- **Requisito:** REQ-20-04, REQ-20-05, REQ-20-06, REQ-20-07, REQ-20-08
- **Camada:** e2e
- **Teste primeiro:** `tests/e2e/blog-layout.spec.ts`
- **Pronto quando:** CA-20-08; os testes do módulo 16 e 18 (`tests/e2e/blog.spec.ts`) passam sobre a estrutura nova, com os mesmos REQ garantidos; axe e invariantes nas 5 páginas.
- **Arquivos:** `tests/e2e/`
- **Depende de:** T-2007, T-2008, T-2009, T-2010
- **Decisões:** CA-16-02 (`blog.spec.ts`) passou a ler o selo com `allTextContents()`: o selo novo
  é mostrado em caixa alta por CSS, e `innerText` devolvia "PNEUS"; a garantia (só artigos da
  categoria) é a mesma. Em `_paginas-modelo.ts`, o texto principal de autor e autores é a bio real.
- **Correção pós-merge (2026-12-10):** a paginação ficava sem estilo nas páginas do blog (o CSS de
  `.ts-paginacao` só vinha com `catalogo.css`); as regras foram para `componentes.css` (global), e
  CA-20-07 confere `display: flex` na paginação do autor.

---

## Pendências

- [cliente D11] **Contrato é proposta.** `busca` (P3) e `CategoriaResumida.total` (P4) esperam o TI (docs/pendencias.md, "Propostas ao backend").
- [cliente D17] **Textos do blog.** A linha de apoio das categorias e os textos "Tudo sobre" são os da API (provisórios); a liveSEO escreve os definitivos.
- [cliente D11] **Tabela achatada em `pneu-ressecado`.** O conteúdo deste artigo (módulo 18) traz a tabela comparativa como parágrafos soltos: o contrato não tem bloco de tabela. Proposta futura ao backend: um bloco `tabela`.
