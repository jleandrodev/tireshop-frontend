# Tasks 09 — Home

Spec: [spec.md](spec.md). Ciclo e portões: [../README.md](../README.md).

Ordem: de cima para baixo. Uma task por vez. Os valores dos casos vêm de `home.json` (3 banners,
4 benefícios, 2 cartões de entrega, 4 itens de segurança, 3 artigos, 6 perguntas),
`produtos-vitrine-ofertas.json` (8 produtos), `lojas.json` (5 lojas) e `navegacao.json` (17 marcas).

---

### [x] T-0901 · Caso de uso `obterPaginaInicial` — 2026-12-01

- **Requisito:** REQ-09-01, REQ-09-05, REQ-09-08, REQ-09-11, REQ-09-12, REQ-09-13, REQ-09-14
- **Camada:** aplicação
- **Teste primeiro:** `layers/conteudo/application/obter-pagina-inicial.spec.ts` (com `ConteudoRepositoryFalso`)
  - devolve a `PaginaInicial` com banners, benefícios, entrega, segurança, blog, texto de apoio, perguntas e `seo`
  - nunca entrega mais de 3 banners, mesmo que a porta mande 5
  - nunca entrega mais de 3 artigos do blog
  - listas vazias (sem banners, sem perguntas) são sucesso
  - erro de rede da porta sai como `Result` de falha, sem lançar
- **Pronto quando:** tipos `PaginaInicial`, `Banner`, `Destaque`, `OpcaoDeEntrega` e `ArtigoDoBlog` em `domain/` (modelo raso, sem classes); `ConteudoRepository.paginaInicial` declarado em `domain/portas.ts`; falso em memória; fábrica `umaPaginaInicial()`.
- **Arquivos:** `layers/conteudo/domain/pagina-inicial.ts`, `portas.ts`, `__fabricas__/pagina-inicial.ts`, `application/obter-pagina-inicial.ts`, `obter-pagina-inicial.spec.ts`, `application/__falsos__/conteudo-repository-falso.ts`, `layers/conteudo/index.ts`
- **Fora do escopo:** produtos, lojas e avaliações (não são deste contexto).
- **Depende de:** T-0101, T-0104
- **Decisões:** Tipos rasos em `domain/pagina-inicial.ts` (`PaginaInicial`, `Banner` com `ImagensDoBanner`, `Destaque`, `OpcaoDeEntrega`, `ArtigoDoBlog`, `TextoDeApoioDaHome`, `PerguntaFrequente`, `SeoDaPagina`) e as constantes `MAXIMO_DE_BANNERS`/`MAXIMO_DE_ARTIGOS` (3). `Imagem` e `HtmlSeguro` são as classes do kernel (os redutores de payload já existem). A data do artigo fica como texto "AAAA-MM-DD" já conferido na borda (o schema exige data válida); a tela formata com `formatarDataCurta`. `obterPaginaInicial(repositorio)` corta banners e artigos em 3. O falso conta as chamadas (`chamadas.total`). Fábricas: `umaPaginaInicial`, `osBannersDaHome`, `osBeneficiosDaHome`, `osItensDeSeguranca`, `osArtigosDaHome`, `asPerguntasDaHome` (textos longos encurtados).

### [x] T-0902 · Caso de uso `listarOfertas`, a vitrine da semana — 2026-12-01

- **Requisito:** REQ-09-04
- **Camada:** aplicação
- **Teste primeiro:** `layers/catalogo/application/listar-ofertas.spec.ts` (com `ProdutoRepositoryFalso`)
  - pede à porta a vitrine `ofertas`, com 8 por página, sem categoria e sem facetas
  - devolve os 8 `ProdutoResumo` na ordem recebida (o primeiro é o 3084)
  - nunca devolve mais de 8, mesmo que a porta mande 12
  - lista vazia é sucesso
  - erro da porta sai como `Result` de falha
- **Pronto quando:** `criarListarOfertas(produtos)`; o critério de vitrine é um caso nomeado do `CriterioDeListagem`, e não um parâmetro solto.
- **Arquivos:** `layers/catalogo/application/listar-ofertas.ts`, `listar-ofertas.spec.ts`, `layers/catalogo/domain/criterio-de-listagem.ts`, `criterio-de-listagem.spec.ts`
- **Fora do escopo:** escolher os produtos da vitrine (é do comercial, vem da API).
- **Depende de:** T-0306, T-0303
- **Decisões:** `CriterioDeListagem.daVitrine('ofertas')` (8 por página, sem categoria nem facetas) e o campo `vitrine?: Vitrine` no critério; as operações derivadas (`alternar`, `comOrdem`…) não carregam a vitrine (viram critério comum). `criarListarOfertas(produtos)` corta em 8 e devolve só os itens (`readonly ProdutoResumo[]`). Testes do critério acrescentados em `criterio-de-listagem.spec.ts`.

### [x] T-0903 · `HttpConteudoRepository.paginaInicial` entende `GET /home` — 2026-12-01

- **Requisito:** REQ-09-01, REQ-09-12, REQ-09-13, REQ-09-17
- **Camada:** adaptador
- **Teste primeiro:** `layers/conteudo/adapters/http/pagina-inicial.mapper.spec.ts` e `http-conteudo-repository.spec.ts` (com `ClienteHttp` falso)
  - `home.json` valida e vira `PaginaInicial` com 3 banners, 4 benefícios, 2 opções de entrega, 4 itens de segurança, 3 artigos e 6 perguntas
  - cada banner traz as duas artes: computador de 1440×320 e celular de 390×290
  - banner com `href: null` vira banner sem link
  - `textoApoio.html` e `faq[].respostaHtml` viram `HtmlSeguro`; `<script>` é recusado
  - a data do artigo ("2026-09-08") vira data; o `href` do artigo precisa ser URL absoluta
  - mais de 3 banners ou falta de `textoApoio` são recusados pelo schema, com o caminho do campo
  - `GET /home` com falha de rede vira `ErroDeRede`; fora do contrato, `ErroDeContrato`
- **Pronto quando:** `PaginaInicialSchema`, `paraPaginaInicial(dto)` e o método `paginaInicial()` prontos; o DTO não sai de `adapters/`.
- **Arquivos:** `layers/conteudo/adapters/http/pagina-inicial.schema.ts`, `pagina-inicial.mapper.ts`, `pagina-inicial.mapper.spec.ts`, `http-conteudo-repository.ts`, `http-conteudo-repository.spec.ts`
- **Fora do escopo:** políticas e institucional (módulos 10 e 11).
- **Depende de:** T-0901, T-0103, T-0104
- **Decisões:** `PaginaInicialSchema` exige `banners.max(3)`, `textoApoio` obrigatório, `blog[].data` como `z.iso.date()` e `blog[].href` como URL http(s) absoluta — regras que o OpenAPI só diz em prosa (o `openapi.yaml` e a fixture não mudaram; a fixture já cumpre). O mapper devolve `ErroDeContrato` com `endpoint: 'GET /home'` e o caminho do campo (ex.: `faq.2.respostaHtml`). 404/422 inesperados viram `ErroDeContrato`, como na navegação.

### [x] T-0904 · `HttpProdutoRepository.listar` pede a vitrine de ofertas — 2026-12-01

- **Requisito:** REQ-09-04
- **Camada:** adaptador
- **Teste primeiro:** `layers/catalogo/adapters/http/http-produto-repository.spec.ts` (com `ClienteHttp` falso)
  - o critério de vitrine monta `GET /produtos?vitrine=ofertas&porPagina=8`, sem `categoria` e sem facetas
  - `produtos-vitrine-ofertas.json` (8 itens, `facetas: []`) vira lista de 8 `ProdutoResumo`
  - o critério comum da listagem continua montando a URL de antes (sem `vitrine`)
  - resposta fora do contrato vira `ErroDeContrato`
- **Pronto quando:** o `ListaDeProdutosSchema` aceita a fixture da vitrine sem mudança de contrato.
- **Arquivos:** `layers/catalogo/adapters/http/http-produto-repository.ts`, `http-produto-repository.spec.ts`
- **Fora do escopo:** o mock (a T-0311 já responde `vitrine=ofertas`).
- **Depende de:** T-0902, T-0309
- **Decisões:** Critério com `vitrine` vira só `{ vitrine, porPagina }` na consulta (sem `ordem` e `pagina`). Provado na URL de verdade (`criarClienteHttp` com `fetch` falso): `?vitrine=ofertas&porPagina=8`, nessa ordem. Sem mudança de contrato.

### [x] T-0905 · O mock serve `GET /home` — 2026-12-01

- **Requisito:** REQ-09-16, REQ-09-17
- **Camada:** mock
- **Teste primeiro:** `server/api/mock/home.get.spec.ts`
  - `GET /api/mock/home` devolve o conteúdo de `mocks/fixtures/home.json`
  - a resposta valida no `PaginaInicialSchema`
  - toda imagem citada (banners e blog) existe em `public/img`
  - `?_falha=500` devolve `problem+json`; `?_atraso=300` demora pelo menos 300 ms
  - `GET /api/mock/produtos?vitrine=ofertas&porPagina=8` devolve os 8 da vitrine, o primeiro o 3084
- **Pronto quando:** a rota usa `responderFixture`; nenhum dado de produto, loja ou avaliação é embutido na resposta de `/home`.
- **Arquivos:** `server/api/mock/home.get.ts`, `home.get.spec.ts`
- **Fora do escopo:** `/lojas` (contexto Lojas) e `/avaliacoes/resumo` (T-0707).
- **Depende de:** T-0008, T-0311, T-0903
- **Decisões:** `responderHome` (pura) + `defineEventHandler`, como `lojas.get.ts`. O caso da vitrine chama `montarListaDeProdutos` com as bases de verdade (o 3084 vem primeiro). A conferência das imagens cobre as 6 artes de banner e as 3 do blog.

### [x] T-0906 · Os casos de uso da Home são ligados aos adaptadores — 2026-12-01

- **Requisito:** REQ-09-16
- **Camada:** infra
- **Teste primeiro:** `layers/conteudo/ui/composables/use-pagina-inicial.spec.ts` (ambiente Nuxt)
  - `useConteudo()` passa a devolver `obterPaginaInicial`; `useCatalogo()`, `listarOfertas`
  - `usePaginaInicial()` busca com `useAsyncData` e expõe `pagina` e `estado`
  - `useOfertas()` busca em chamada própria e expõe `itens`, `estado` e `tentarDeNovo()`
  - com os provedores trocados no teste, os dois usam os falsos
  - erro em `useOfertas()` não muda o `estado` de `usePaginaInicial()`
- **Pronto quando:** o plugin do contexto Conteúdo é o único lugar que instancia `HttpConteudoRepository`; nada da Home vai para store (ADR 0007).
- **Arquivos:** `app/plugins/` (plugin do Conteúdo e `10.catalogo.ts`), `layers/conteudo/ui/composables/use-conteudo.ts`, `use-pagina-inicial.ts`, `use-pagina-inicial.spec.ts`, `layers/catalogo/ui/composables/use-ofertas.ts`, `use-ofertas.spec.ts`, os `index.ts` das duas layers
- **Fora do escopo:** telas.
- **Depende de:** T-0903, T-0904, T-0312
- **Decisões:** `SIMBOLO_CONTEUDO_REPOSITORY` + `useConteudo()` (`use-conteudo.ts`), fornecido pelo mesmo `12.conteudo.ts` (sem número novo); `10.catalogo.ts` não mudou — `listarOfertas` sai do `ProdutoRepository` em `useCatalogo()`. `usePaginaInicial()` busca no servidor (chave `pagina-inicial`) e expõe `pagina`, `estado` e `pronto` (a promessa da busca, para a página esperar); `useOfertas()` busca só no navegador (`server: false`, `lazy`, chave `ofertas-da-semana`) e expõe `itens`, `estado`, `erro` e `tentarDeNovo`. O caso "erro em `useOfertas()` não muda o `estado` de `usePaginaInicial()`" junta dois contextos, então mora na composição: `tests/nuxt/home-blocos.spec.ts` (nenhuma layer importa a outra).

### [x] T-0907 · `CarrosselBanners` mostra as campanhas e só troca quando o usuário pede — 2026-12-01

- **Requisito:** REQ-09-01, REQ-09-02, REQ-09-18
- **Camada:** ui
- **Teste primeiro:** `layers/conteudo/ui/components/CarrosselBanners.spec.ts`
  - renderiza 3 slides, cada um com `role="group"`, `aria-roledescription="slide"` e o rótulo "1 de 3"
  - cada slide é um `picture` com a arte de celular (390×290) até 899 px e a de computador (1440×320) acima
  - o `alt` é o da API ("Ofertas em pneus aro 17 a 22. Pneus para carros, SUVs e pick-ups com preço de promoção.")
  - o primeiro banner tem `fetchpriority="high"` e não é preguiçoso; os outros têm `loading="lazy"`
  - "Próxima campanha" mostra o segundo e marca o segundo ponto com `aria-current`; "Ver campanha 3" vai direto ao terceiro
  - com temporizadores falsos avançados em 30 segundos, o banner não muda
  - com um banner só, não há setas nem pontos; banner sem `href` não é link
  - a seção tem `aria-roledescription="carrossel"` e o rótulo "Campanhas"
- **Pronto quando:** usa o `Carrossel` de `shared/ui` e as classes `ts-banner*`; não existe `setInterval` nem `autoplay` no componente.
- **Arquivos:** `layers/conteudo/ui/components/CarrosselBanners.vue`, `CarrosselBanners.spec.ts`
- **Fora do escopo:** o filtro sobreposto (a página posiciona, T-0913).
- **Depende de:** T-0901, T-0111
- **Decisões:** O `Carrossel` de shared/ui ganhou props opcionais (rótulos das setas, tag e classes de raiz/trilho/item/controles, `atributosDoItem`, `controlesAntes`) e o encaixe `controles` (com `anterior`, `proximo`, `irPara`, índice, total, `podeVoltar`, `podeAvancar`); o índice e o estado das setas passam a acompanhar a rolagem do trilho (arraste, teclado), como o `site.js` do protótipo. Testes novos em `Carrossel.spec.ts`; os antigos passam sem mudança. O banner usa trilho `div` com slides `div[role=group]` (lista com `role` nos itens quebraria a semântica de lista). Cada `<source>` do celular leva `width`/`height` (390×290) para reservar a altura certa. O contrato manda uma arte por tela (`@2x`); o `srcset` 1x/2x do protótipo não entra (Pendências). O caso "não existe setInterval nem autoplay" lê o próprio `.vue`, sem os comentários.

### [x] T-0908 · `VitrineOfertas` mostra as ofertas da semana — 2026-12-01

- **Requisito:** REQ-09-04
- **Camada:** ui
- **Teste primeiro:** `layers/catalogo/ui/components/VitrineOfertas.spec.ts`
  - há uma `section` com o H2 "Ofertas da semana" e a introdução
  - com 8 produtos, renderiza 8 `CardProduto` na ordem recebida
  - o `comprar` de um card é repassado com o código do produto
  - carregando, mostra 8 esqueletos de card
  - em erro, mostra a mensagem com "Tentar de novo" e emite `tentar-de-novo`
  - sem produtos, a seção não é renderizada
  - o link "Ver todas as promoções" recebe o destino por `props`
- **Pronto quando:** usa a grade `ts-grade-produtos`; esconder o 7º e o 8º card no celular é regra do CSS da Home (`home.css`), conferida no e2e.
- **Arquivos:** `layers/catalogo/ui/components/VitrineOfertas.vue`, `VitrineOfertas.spec.ts`
- **Fora do escopo:** carrossel de ofertas; o minicart (módulo 06).
- **Depende de:** T-0313, T-0113
- **Decisões:** Props `estado` (`EstadoDasOfertas`), `produtos`, `erro` e `hrefTodas`; emite `comprar` e `tentar-de-novo`. Esqueletos de 420 px (como o `VejaTambem`). O "Tentar de novo" é o do `EstadoDeErro` (só aparece em `ErroDeRede`, que é o que o 500 do mock vira).

### [x] T-0909 · Os blocos editoriais: benefícios, entrega e segurança — 2026-12-01

- **Requisito:** REQ-09-05, REQ-09-08, REQ-09-11
- **Camada:** ui
- **Teste primeiro:** `layers/conteudo/ui/components/BlocosDaHome.spec.ts`
  - `BlocoBeneficios` mostra 4 itens com ícone decorativo, título em H3 ("5% de desconto à vista") e texto; a seção tem o rótulo "Condições de compra"
  - `BlocoEntrega` mostra o H2 "Entrega em todo o Brasil" e 2 cartões, "No seu endereço" e "Em uma oficina conveniada", com títulos em H3
  - `BlocoSeguranca` mostra o H2 "Compre com segurança", 4 itens (o primeiro "Nota fiscal e termo de garantia") e o botão "Falar no WhatsApp", com o link recebido por `props`
  - ícone desconhecido cai em um ícone padrão, sem erro
  - com a lista vazia, o bloco não é renderizado
  - nenhum dos três blocos tem H1
- **Pronto quando:** três componentes burros, com as classes `ts-beneficios`, `ts-entrega` e `ts-seguranca`; o mapa de nome de ícone para o sprite fica em um arquivo só.
- **Arquivos:** `layers/conteudo/ui/components/{BlocoBeneficios,BlocoEntrega,BlocoSeguranca}.vue`, `icones-da-home.ts`, `BlocosDaHome.spec.ts`
- **Fora do escopo:** link "Ver oficinas conveniadas" (sem destino no contrato; ver Pendências).
- **Depende de:** T-0901
- **Decisões:** `icones-da-home.ts` com o mapa do protótipo (`ICONE_BENEFICIO` e `ICONE_SEG` do `build.py`), `ICONE_PADRAO = 'circle'` e os ícones da entrega por posição (casa e oficina: o contrato não tem ícone de entrega). `BlocoSeguranca` recebe `hrefWhatsapp` (a página o monta com o contato da navegação). O link "Ver oficinas conveniadas" não entra (sem destino).

### [x] T-0910 · Departamentos em grade e marcas em carrossel, a partir da navegação — 2026-12-01

- **Requisito:** REQ-09-07, REQ-09-09
- **Camada:** ui
- **Teste primeiro:** `layers/conteudo/ui/components/GradeDepartamentos.spec.ts` e `CarrosselMarcas.spec.ts`
  - `GradeDepartamentos` mostra o H2 "Pneus para cada tipo de veículo" e um link por departamento, com ícone decorativo, nome e o `resumoAros`
  - cada link usa o `href` do departamento que veio da navegação
  - `CarrosselMarcas` mostra o H2 "As 17 marcas que vendemos" (o número é a contagem recebida) e 17 logos com `alt` igual ao nome, `width`, `height` e `loading="lazy"`
  - marca com `href` é link; com `href: null`, é só a imagem
  - as setas "Marcas anteriores" e "Próximas marcas" movem o trilho; com temporizadores falsos avançados em 30 segundos, o trilho não se move
  - sem departamentos ou sem marcas, o bloco correspondente não é renderizado
- **Pronto quando:** os dois recebem os dados por `props` (a página passa o que o layout já buscou com `obterNavegacao`); `CarrosselMarcas` usa o `Carrossel` de `shared/ui`, sem botão de pausa.
- **Arquivos:** `layers/conteudo/ui/components/GradeDepartamentos.vue`, `CarrosselMarcas.vue`, os dois `.spec.ts`
- **Fora do escopo:** o mega menu (módulo 02).
- **Depende de:** T-0111
- **Decisões:** Os dois componentes ficam em Conteúdo e recebem os dados por prop. Departamento ou marca sem `href` vira `div`/`span` (não link). `CarrosselMarcas` usa o `Carrossel` com `controlesAntes`: o H2 e as setas ficam no cabeçalho, como no protótipo; sem botão de pausa. Fábrica nova `asMarcasDaNavegacao()` (as 17 marcas de `navegacao.json`).

### [x] T-0911 · `LojasDaHome` mostra as lojas em cartões e, no celular, em carrossel manual — 2026-12-01

- **Requisito:** REQ-09-06
- **Camada:** ui
- **Teste primeiro:** `layers/lojas/ui/components/LojasDaHome.spec.ts`
  - há o H2 da seção, a introdução e o link "Ver todas as lojas"
  - com as 5 lojas de `lojas.json`, renderiza 5 cartões em uma `ol` com o rótulo "Lojas físicas", na ordem recebida (Novo Hamburgo primeiro)
  - cada cartão tem a cidade em H3, o endereço, o horário, o telefone como link `tel:` e o botão "Ver a loja" com link para `rotas.loja`
  - as setas "Loja anterior" e "Próxima loja" movem o trilho; a primeira começa desativada
  - com temporizadores falsos avançados em 30 segundos, o trilho não se move
  - sem lojas, ou em erro, a seção não é renderizada
- **Pronto quando:** reutiliza `CartaoLoja` e o `Carrossel` de `shared/ui`; recebe as lojas por `props`; `useLojasDaHome()` chama `listarLojas` em chamada própria.
- **Arquivos:** `layers/lojas/ui/components/LojasDaHome.vue`, `LojasDaHome.spec.ts`, `layers/lojas/ui/composables/use-lojas-da-home.ts`, `use-lojas-da-home.spec.ts`
- **Fora do escopo:** `CartaoLoja`, `listarLojas`, `HttpLojaRepository` e o mock de `/lojas` (contexto Lojas; ver Pendências).
- **Depende de:** T-0111, T-0105, T-1205 (`listarLojas`), T-1211 (mock de `/lojas`), T-1213 (`CartaoLoja`): o primeiro trecho do módulo 12 é executado antes deste módulo (ver roadmap)
- **Decisões:** `LojasDaHome` recebe `lojas` e `estado` (`EstadoDasLojasDaHome`); carregando, 5 esqueletos na mesma `ol.ts-lojas` (sem salto); vazio ou erro, a seção some. `useLojasDaHome()` busca só no navegador (chave `lojas-da-home`). Os dois saem pela API pública de Lojas (`LojasDaHome` também como export nomeado, como os cartões). O H2 "Cinco lojas físicas…" é texto fixo do protótipo (Pendências).

### [x] T-0912 · `BlogDaHome` lista os três artigos com link para o blog atual — 2026-12-01

- **Requisito:** REQ-09-12
- **Camada:** ui
- **Teste primeiro:** `layers/conteudo/ui/components/BlogDaHome.spec.ts`
  - há o H2 "Guia do Pneu" e 3 artigos, cada um em um `article`
  - o título fica em H3, com link para a URL externa do artigo (`https://www.tireshop.com.br/Blog/pneu-ressecado`)
  - mostra "Pneus · 08/09/2026" e o resumo
  - a arte tem `alt` vazio, `width`, `height` e `loading="lazy"`
  - as setas "Artigo anterior" e "Próximo artigo" existem para o carrossel do celular
  - sem artigos, a seção não é renderizada
- **Pronto quando:** usa as classes `ts-blog` e `ts-artigo`; a data usa `shared/formatacao`; o link "Ver todos os artigos" recebe o destino por `props`.
- **Arquivos:** `layers/conteudo/ui/components/BlogDaHome.vue`, `BlogDaHome.spec.ts`
- **Fora do escopo:** páginas do blog.
- **Depende de:** T-0901, T-0111
- **Decisões:** Props `artigos` e `hrefTodos` (`null` esconde o link). A data sai com `formatarDataCurta` ("08/09/2026"). A arte usa a imagem única do contrato (640×385), sem o `srcset` do protótipo.

### [x] T-0913 · A Home compõe os blocos de quatro contextos, na ordem do protótipo — 2026-12-01

- **Requisito:** REQ-09-03, REQ-09-10, REQ-09-13, REQ-09-14, REQ-09-15, REQ-09-16, REQ-09-18
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/home.spec.ts` (computador), contra o mock
  - CA-09-01 e CA-09-02 (o banner não muda em 8 segundos; a seta troca)
  - CA-09-04 em 1440 px (8 cards em 2 linhas de 4) e CA-09-05 (5 lojas, botão "Ver a loja" com o fundo do token da marca)
  - CA-09-06: H1 único dentro do texto de apoio, com a imagem ao lado e "Ler mais"
  - CA-09-07 e CA-09-08 (ordem das seções; a faixa de avaliações aparece uma vez)
  - as perguntas são um acordeão com 6 itens, ao lado do botão do WhatsApp com "(41) 3317-2251"
  - CA-09-09: falha em `/produtos`, em `/lojas` ou em `/avaliacoes/resumo` mantém o status 200 e os outros blocos
  - Comprar no primeiro card adiciona o 3084 e abre o minicart
  - toda imagem abaixo da primeira dobra tem `loading="lazy"`; nenhum `iframe` na página
- **Pronto quando:** `app/pages/index.vue` usa `usePaginaInicial`, `useOfertas`, `useLojasDaHome` e `useResumoDaLoja`, cada um pela API pública do seu contexto; carrega `home.css` só nesta página; o layout não repete a faixa de avaliações nesta rota.
- **Arquivos:** `app/pages/index.vue`, `tests/e2e/home.spec.ts`
- **Fora do escopo:** metadados (T-0914); celular (T-0915).
- **Depende de:** T-0905, T-0906, T-0907, T-0908, T-0909, T-0910, T-0911, T-0912, T-0708, T-0710, T-0109, T-0115, T-0205, módulo 05 (FiltroPneus), módulo 06 (useCarrinho)
- **Decisões:** A página chama `useNavegacao()` antes de qualquer `await` (reaproveita a busca do cabeçalho: o e2e "uma única chamada a /navegacao" continua valendo) e só depois espera `usePaginaInicial().pronto`; sem `/home`, `createError` 500. A faixa de avaliações entra como seção da página (o lugar `faixa` do layout segue vazio); enquanto carrega, a página mostra a seção com o H2 e dois esqueletos (nota e depoimentos), sem redutor de payload novo porque o resumo só é buscado no navegador. "Ver todas as promoções" leva a `rotas.categoria('pneus-para-carros')` (o destino do protótipo); "Ver todos os artigos", ao índice do blog tirado do link do primeiro artigo. A imagem do texto de apoio é o arquivo fixo `seo-q@1x.webp` (560×560). As perguntas usam o `Acordeao` de shared/ui. Fora do módulo: o selo de frete do `CardProduto` ganhou `loading="lazy"` (como no protótipo; o e2e de imagens preguiçosas o pegou), com o caso no `CardProduto.spec.ts`. `tests/e2e/_home.ts` reúne as ajudas. E2E de outros módulos que abrem `/` ajustados à Home de verdade: `busca-cabecalho.spec.ts` (o botão "Buscar" do cabeçalho com `exact: true`, porque agora há "Buscar pneus" no filtro), `minicart-layout.spec.ts` (CA-06-06, "página sem filtro", passa a usar `/p/3084`, que só tem o filtro compacto), e os testes de invariantes de `carrinho`, `minicart-layout`, `navegacao` e `navegacao-celular` chamam `carregarImagensPreguicosas(page)` (nova, em `_invariantes.ts`) antes de conferir, para as imagens `lazy` abaixo da dobra carregarem.

### [x] T-0914 · Metadados e dados estruturados da Home — 2026-12-01

- **Requisito:** REQ-09-17
- **Camada:** aplicação
- **Teste primeiro:** `layers/conteudo/application/metadados-da-home.spec.ts`
  - o título é "TireShop: pneus novos com nota fiscal e garantia, em até 12x sem juros" e a descrição vem de `seo`
  - a canônica é a raiz do site, sem parâmetros
  - gera `FAQPage` com as 6 perguntas, com a resposta em texto (sem tags)
  - sem perguntas, não gera `FAQPage`
  - não gera `BreadcrumbList` (a Home não tem migalhas)
- **Pronto quando:** função pura; a página aplica com `useSeoMeta` e `useHead`; o e2e prova o CA-09-10 no HTML do servidor (JavaScript desligado).
- **Arquivos:** `layers/conteudo/application/metadados-da-home.ts`, `metadados-da-home.spec.ts`, `app/pages/index.vue`, `tests/e2e/home.spec.ts`
- **Fora do escopo:** `Organization` e `WebSite` (ver Pendências); sitemap.
- **Depende de:** T-0913, T-0106
- **Decisões:** `metadadosDaHome(pagina, origem)`, pura, no padrão de `metadadosDoHub`: canônica `${origem}/`, `robots` "index, follow" e só o `FAQPage` (via `faqPage` do kernel). Os casos de HTML do servidor (CA-09-06 e CA-09-10) pedem a página com `request.get('/')`, sem JavaScript.

### [x] T-0915 · A Home passa nos invariantes, no computador e no celular — 2026-12-01

- **Requisito:** REQ-09-02, REQ-09-03, REQ-09-04, REQ-09-06, REQ-09-12, REQ-09-18
- **Camada:** e2e
- **Teste primeiro:** `tests/e2e/home-invariantes.spec.ts` (projetos `computador` 1440 e `celular` 390)
  - `conferirInvariantes(page)` passa nos dois tamanhos
  - em 390×844: CA-09-03 (arte de 390×290; a base do campo de largura do filtro fica em até 844 px, regra `_home` do `verify.py`)
  - em 390: "Ofertas da semana" mostra 6 cards em 3 linhas de 2; lojas e blog são carrosséis que andam pelas setas e pelo arraste
  - nenhum carrossel (banners, lojas, marcas, depoimentos, blog) muda de posição em 8 segundos sem interação
  - o banner anda pelo teclado (trilho focado, setas) e os pontos têm alvo de pelo menos 24 px
  - o primeiro banner é a maior imagem da primeira dobra e tem `fetchpriority="high"`; não há salto de layout ao carregar os blocos (espaços reservados)
  - fluxo completo no celular: escolher 225/45 R17 no filtro e chegar à categoria da medida
- **Pronto quando:** o arquivo roda nos dois projetos do Playwright; regressão visual da Home dentro da tolerância, comparada ao protótipo.
- **Arquivos:** `tests/e2e/home-invariantes.spec.ts`
- **Fora do escopo:** medir LCP e CLS com Lighthouse (roda no CI, em modo aviso).
- **Depende de:** T-0914, T-0010
- **Decisões:** Regressão visual não foi feita, pelo mesmo motivo da T-0431 e da T-0815 (sem `toHaveScreenshot` nem imagem igual no CI e no contêiner). `_invariantes.ts`: exceções `.ts-banner__ponto` (24 px, como `.ts-carrossel__ponto`) e `.ts-loja__tel` (link de texto do cartão; o `verify.py` não mede links de texto); imagem sem caixa (dentro de `display: none`, como o 7º e o 8º card no celular) não conta como quebrada; as mensagens de erro passaram a dizer qual elemento falhou. O "arraste" é provado com o gesto de rolagem horizontal (`mouse.wheel`), porque o projeto `celular` do Playwright não tem toque. O salto de layout é medido com `PerformanceObserver` (`layout-shift`, CLS < 0,1).

---

## Pendências

- [task T-0911] **Contexto Lojas antes da Home.** _Resolvida em 01/12/2026: o primeiro trecho do módulo 12 (T-1201..T-1213) entrou antes deste módulo, e a T-0911 usou `listarLojas`, o mock de `/lojas` e o `CartaoLoja`._ A seção de lojas precisa de `listarLojas`, `HttpLojaRepository.listar`, do mock de `GET /lojas` e de `CartaoLoja`. Se o módulo 02 (mega menu "Lojas Físicas") não os criar, a T-0911 fica bloqueada até o módulo 12: ajustar o roadmap ou adiantar essas tasks.
- [encerrada: `docs/domain/conteudo.md` corrigido: departamentos e marcas vêm da `Navegacao`] **Departamentos e marcas.** `domain/conteudo.md` diz que `PaginaInicial` tem `departamentos` e `marcas`, mas `home.json` e o schema `PaginaInicial` do `openapi.yaml` não têm esses campos. Usamos os de `GET /navegacao` (T-0910). Corrigir o documento do domínio ou o contrato.
- [cliente D9] **Marcas com rotação automática no protótipo.** `home.html.j2` usa `data-autoplay="5000"` com botão de pausa no carrossel de marcas; `docs/testing.md` diz "nenhum carrossel anda sozinho". Seguimos o `testing.md` (carrossel manual). Confirmar com o cliente se a rotação das marcas era desejada.
- [encerrada: o RF-17 do PRD já lista a ordem do protótipo] **Ordem dos blocos.** O RF-17 do PRD lista "departamentos, lojas, marcas, entrega"; o protótipo validado tem "lojas, departamentos, entrega, marcas" (lojas logo depois dos benefícios, RT29). Seguimos o protótipo.
- [cliente D12] **Títulos e links fixos.** Os títulos das seções ("Ofertas da semana", "Cinco lojas físicas, do Rio Grande do Sul a São Paulo", "Guia do Pneu"…), o destino de "Ver todas as promoções", de "Ver todos os artigos" e de "Ver oficinas conveniadas" não estão no contrato de `/home`. Hoje são texto do frontend; os dois últimos não têm destino no protótipo (`#`). Decidir se viram campos da API (premissa P5 do PRD: conteúdo editável).
- [cliente D11] **Imagem do texto de apoio.** É um arquivo fixo (`/img/banners/seo-q@1x.webp`), não vem da API.
- [task T-1401] **Vitrine × produto 4360.** Em `produtos-vitrine-ofertas.json` o 4360 vem `em_estoque`, com preço de R$ 309,00; em `produto-4360-sem-estoque.json` o mesmo código está sem estoque. O card da Home mostra Comprar e a página do produto, Avise-me. Alinhar as fixtures.
- [cliente D11] **Tamanho das artes do blog.** A fixture manda 640×360; o protótipo usava 400×241 com `srcset`. O contrato só tem uma imagem por artigo.
- [cliente D10] **`Organization` e `WebSite` no JSON-LD da Home.** Não estão no RNF-01 nem no ADR 0011. Perguntar à liveSEO.
- [cliente D14] **Falha de `GET /home`.** Sem ela não há H1 nem metadados; a página mostra a tela de erro. Se o cliente preferir a Home parcial, é mudança de requisito.
- [task T-1406] **Âncora `#faq-medida` (achado na T-0915).** O filtro de pneus (módulo 05) tem o link "Onde encontro a medida?" para `/#faq-medida`; no protótipo, a pergunta da medida na Home tinha esse id e abria ao clicar. O `Acordeao` de shared/ui não põe id no item, e `home.json` não marca qual pergunta é a da medida. Hoje o link leva ao topo da Home. Decidir: um campo na pergunta (`ancora`) no contrato, ou a página procurar "medida" no texto.
- [cliente D11] **Arte do banner em 1x e 2x.** O protótipo servia `@1x` e `@2x` (`srcset`); o contrato de `/home` traz uma imagem por tela, e a fixture aponta para a `@2x` (1440×320 em 2x pesa mais no celular e no computador comum). Se o backend puder mandar as duas densidades, vale um campo novo (mudança de contrato, seção 5 do AGENTS.md).
- [task T-1624] **"Ver todos os artigos" (resolvida: leva a `/blog`).** Sem destino no contrato; a página usa o índice do blog tirado do link do primeiro artigo (`https://www.tireshop.com.br/Blog/`). Confirmar a URL com o cliente (ou virar campo da API, junto com os outros títulos e links fixos).
- [cliente D14] **Telefone do cartão de loja com 22 px de altura.** `.ts-loja__tel` (CSS do protótipo) é link de texto em `inline-block`; os invariantes ganharam a exceção (o `verify.py` do protótipo não media links de texto). Se o cliente quiser 44 px em todo alvo de toque, é mudança de CSS do cartão validado.
- [task T-1310] **Regressão visual (T-0915).** Não feita, pelo mesmo motivo da T-0431 (módulo 04) e da T-0815 (módulo 08).
