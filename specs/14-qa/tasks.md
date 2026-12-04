# Tasks 14 — Ajustes de QA

Spec: [spec.md](spec.md). Ciclo e portões: [../README.md](../README.md).

Ajustes da validação visual de 02/12/2026, com o protótipo como referência. Os ids começam em T-1431
porque T-1401 a T-1424 são do backlog pós-entrega ([pendencias.md](../../docs/pendencias.md)).

---

### [x] T-1431 · O mapa aparece direto, sob demanda do navegador — 2026-12-02

- **Requisito:** REQ-14-01
- **Camada:** ui
- **Teste primeiro:** `layers/shared/ui/Capas.spec.ts`
  - o mapa mostra o `iframe` direto, com `loading="lazy"`, e nenhum botão
  - e2e: `loja.spec.ts`, `lojas-hub.spec.ts`, `kernel.spec.ts` e CA-13-07 da `auditoria-carga.spec.ts` (nas páginas com mapa, um só `iframe`, do Google)
- **Pronto quando:** CA-14-01; ADR 0012, REQ-01-18, REQ-12-04, REQ-12-17 e T-1308 revistos; o ponto de LGPD está em `docs/pendencias.md` (D15).
- **Arquivos:** `layers/shared/ui/CapaDeMapa.vue`, `layers/lojas/ui/components/LojaMapa.vue`, `HubOndeEstamos.vue`, `app/assets/css/institucional.css`, `docs/adr/0012-terceiros-atras-de-portas.md`
- **Depende de:** T-1308
- **Decisões:** o nome `CapaDeMapa` ficou (a mudança é de comportamento). A prop do link do Google Maps saiu: cada seção já tem o próprio "Abrir no Google Maps".

### [x] T-1432 · A primeira dobra da categoria volta a ser a do protótipo, com o FAQ no fim — 2026-12-02

- **Requisito:** REQ-14-02
- **Camada:** ui
- **Teste primeiro:** `layers/catalogo/ui/components/TopoCategoria.spec.ts`
  - ícone do departamento ao lado do H1; "página X de Y" só com mais de uma página
  - `categoria.mapper.spec.ts`: mapeia `arte` e recusa arte sem largura
  - e2e `listagem.spec.ts`: arte à esquerda do filtro, ícones nas abas, texto de apoio em seção própria e 7 perguntas com o WhatsApp
- **Pronto quando:** CA-14-02.
- **Arquivos:** `app/assets/css/catalogo.css`, `layers/catalogo/domain/categoria.ts`, `adapters/http/categoria.mapper.ts`, `ui/components/ArteCategoria.vue`, `TopoCategoria.vue`, `FiltroPneus.vue`, `layers/shared/ui/Guias.vue`, `app/pages/c/[slug].vue`
- **Depende de:** T-1431
- **Decisões:** o ícone vem de `iconeDoDepartamento` (exportado pelo Conteúdo) e é a página que o passa ao Catálogo. A arte usa as duas imagens do contrato (`picture`), sem `srcset` de densidade: o contrato traz uma imagem por tamanho. A arte é a imagem prioritária da dobra.

### [x] T-1433 · O card de produto volta a ser o do protótipo — 2026-12-02

- **Requisito:** REQ-14-03
- **Camada:** ui
- **Teste primeiro:** `layers/catalogo/ui/components/CardProduto.spec.ts`
  - Comprar é filho direto do corpo, em largura total
  - selo de frete na mídia, depois da foto
  - nota em número, estrelas sempre cheias (as vazias em cinza)
  - linha do desconto à vista, parcela em negrito e "Preço anterior:" antes do valor
- **Pronto quando:** CA-14-03; a variante de loja continua sem selo de frete.
- **Arquivos:** `layers/catalogo/ui/components/CardProduto.vue`, `CardProduto.spec.ts`, `CardProduto.loja.spec.ts`
- **Depende de:** T-1432
- **Decisões:** o percentual do à vista é o da API (`descontoPercentual`), nunca um número fixo.

### [x] T-1434 · Espaço do texto de apoio, barra de topo fora do cabeçalho fixo e elementos perdidos do protótipo — 2026-12-02

- **Requisito:** REQ-14-04
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/listagem.spec.ts`
  - o texto de apoio é uma seção cinza própria, separada da vitrine
  - a barra de topo fica fora do `header` e a lateral fixa não passa por baixo dele
- **Pronto quando:** CA-14-04; barra de topo, mega menus, menu do celular, barra e painel de filtros, filtro compacto, aviso do painel por aro e rodapé conferidos contra os parciais do protótipo; o menu principal usa `ts-container`.
- **Arquivos:** `app/pages/c/[slug].vue`, `layers/conteudo/ui/components/*`, `layers/shared/ui/Dialogo.vue`, `layers/catalogo/ui/components/*`, `app/layouts/default.vue`
- **Depende de:** T-1433
- **Decisões:** a nota do selo "Loja confiável" vem do layout, pela API pública de Avaliações (resolve a T-1405 do backlog). "Meus Pedidos" continua sem destino (área logada, próxima onda). Na validação nas telas: os atalhos `/#secao` deixam de aparecer como página atual na Home e os campos da newsletter ocupam a coluna.

### [x] T-1435 · O Sobre nós abre com banner e fatos; a apresentação fica clara, abaixo — 2026-12-02

- **Requisito:** REQ-14-05
- **Camada:** e2e
- **Teste primeiro:** `tests/e2e/sobre-nos.spec.ts`
  - a ordem é banner, fatos, apresentação clara com o H1
  - a capa do vídeo da apresentação é `lazy`
  - `sobre-nos-celular.spec.ts`: empilhado, sem rolagem horizontal
- **Pronto quando:** CA-14-05; spec 11 revista.
- **Arquivos:** `app/pages/sobre-nos.vue`, `layers/conteudo/ui/components/SobreBanner.vue`, `SobreHero.vue`, `app/assets/css/institucional.css`, `public/img/institucional/banner-sobre-nos-*.webp`, `docs/design/artes/sobre-nos-banner.jpeg`
- **Depende de:** T-1434
- **Decisões:** o banner é a arte do cliente, enviada em 2026-12-03: no computador inteira (1200×509), no celular um recorte do lado do texto. Na regressão visual, o banner é mascarado e a tolerância do Sobre nós sobe (0,25 e 0,32), porque a ordem saiu da do protótipo; categoria, Home, políticas, produto e Comparar descem (a categoria, de 0,29/0,32 para 0,04/0,08).

### [x] T-1436 · A página de não encontrado ganha o 404 grande, o filtro e o blog, e os ícones voltam — 2026-12-02

- **Requisito:** REQ-14-06
- **Camada:** e2e
- **Teste primeiro:** `tests/e2e/nao-encontrado.spec.ts`
  - o documento da 404 tem `symbol#i-whatsapp`
  - "404" decorativo, botão, filtro e blog, nesta ordem
  - a busca feita na 404 leva à categoria e a página de erro some
- **Pronto quando:** CA-14-06; a 500 segue mínima.
- **Arquivos:** `app/error.vue`, `app/components/PaginaNaoEncontrada.vue`, `app/assets/css/componentes.css`
- **Depende de:** T-1434
- **Decisões:** a causa dos ícones era o `SpriteDeIcones`, que só existia em `app.vue`. As buscas ficam num componente próprio, para a 500 não depender da API.

### [x] T-1437 · No servidor, o mock com base relativa é chamado por dentro do Nitro — 2026-12-02

- **Requisito:** REQ-14-07
- **Camada:** infra
- **Teste primeiro:** `layers/shared/http/use-cliente-http.spec.ts`
  - no Nitro, a base relativa vai por `event.fetch`, com o cookie
  - a base absoluta continua saindo pela rede
  - `tests/infra/imagem.spec.ts`: a fumaça pede `/` com um Host que o contêiner não alcança
- **Pronto quando:** CA-14-07; `sh scripts/fumaca-imagem.sh` passa. **CI:** o job Imagem passa a conferir o caso, pelo mesmo script; nenhum job novo.
- **Arquivos:** `layers/shared/http/use-cliente-http.ts`, `use-cliente-http.spec.ts`, `scripts/fumaca-imagem.sh`, `tests/infra/imagem.spec.ts`
- **Depende de:** T-1436
- **Decisões:** prefixar a origem pedida fazia a Home responder 500 no `compose --profile prod` (porta 3001 para a 3000 de dentro). Fora do Nitro (sem `event.fetch`) vale o prefixo antigo.

### [x] T-1438 · UTV e OTR ganham ícones próprios, sobre pneus — 2026-12-02

- **Requisito:** REQ-14-08
- **Camada:** ui
- **Teste primeiro:** `layers/shared/ui/sprite.spec.ts` e `layers/conteudo/ui/icone-do-departamento.spec.ts`
  - `utv` e `otr` apontam para o desenho próprio, preenchido em `currentColor`
  - cada um tem dois pneus grandes
- **Pronto quando:** CA-14-08; conferidos ampliados e no tamanho real na grade, no mega menu e no menu do celular.
- **Arquivos:** `app/assets/icons/custom/utv.svg`, `otr.svg`, `layers/conteudo/ui/icone-do-departamento.ts`
- **Depende de:** T-1437
- **Decisões:** desenho próprio (sem biblioteca externa). `mdi/atv.svg` e `mdi/bulldozer.svg` ficaram sem uso. A fonte do protótipo (`ui/icons/custom`, `tools/hifi/build.py`) recebeu os mesmos desenhos.

### [x] T-1439 · Entrar, criar conta, recuperar a senha e sair — 2026-12-02

- **Requisito:** REQ-14-09
- **Camada:** ui
- **Teste primeiro:** `layers/conta/domain/conta.spec.ts`, `layers/conta/application/conta.spec.ts`, `server/api/mock/conta/conta.spec.ts` e `tests/e2e/conta.spec.ts`
  - senha errada recusa; sem sessão, a conta redireciona no servidor e volta ao destino
  - o HTML público sai sem nome; cookie `HttpOnly`; nada no armazenamento do navegador
  - a tela de login e a resposta da sessão não trazem credencial
- **Pronto quando:** CA-14-09 e CA-14-10.
- **Arquivos:** `layers/conta/`, `app/pages/entrar.vue`, `app/pages/recuperar-senha.vue`, `app/middleware/`, `server/api/mock/conta/`, `docs/adr/0015-autenticacao-por-sessao-em-cookie.md`
- **Depende de:** T-1438
- **Decisões:** contratos propostos (ADR 0015). O acesso de demonstração não aparece na tela nem na API; vai nas instruções a quem valida. Conta fictícia, copiada por sessão.

### [x] T-1440 · Visão geral e lista de pedidos — 2026-12-02

- **Requisito:** REQ-14-10
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/conta.spec.ts` e `layers/conta/adapters/http/http-conta-gateway.spec.ts`
  - filtro "Em andamento" e "Entregues" pela URL
  - falha da API mostra o estado de erro sem mandar ao login
- **Pronto quando:** a conta de demonstração mostra cinco pedidos em situações diferentes.
- **Arquivos:** `app/pages/minha-conta/index.vue`, `app/pages/minha-conta/pedidos/index.vue`, `layers/conta/ui/components/CartaoDePedido.vue`
- **Depende de:** T-1439

### [x] T-1441 · Detalhe do pedido — 2026-12-02

- **Requisito:** REQ-14-11
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/conta.spec.ts`
  - etapa atual marcada; documento sem `url` aparece "em preparação"
  - pedido que não existe responde 404
- **Pronto quando:** os valores são os da API; o documento de demonstração se declara sem valor fiscal.
- **Arquivos:** `app/pages/minha-conta/pedidos/[numero].vue`, `layers/conta/ui/components/LinhaDoTempo.vue`, `public/demo/documento-de-demonstracao.pdf`
- **Depende de:** T-1440

### [x] T-1442 · Dados, senha e endereços — 2026-12-02

- **Requisito:** REQ-14-12
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/conta.spec.ts` e `layers/conta/domain/conta.spec.ts`
  - salvar o nome muda o cabeçalho; incluir e remover endereço
  - a conta de demonstração não troca e-mail nem senha
- **Pronto quando:** erros ligados aos campos, com foco no primeiro.
- **Arquivos:** `app/pages/minha-conta/dados.vue`, `app/pages/minha-conta/enderecos.vue`, `layers/conta/ui/components/`
- **Depende de:** T-1439

### [x] T-1443 · O frete é simulado para vários itens de uma vez — 2026-12-02

- **Requisito:** REQ-14-14
- **Camada:** aplicação
- **Teste primeiro:** `layers/entrega/application/simular-frete.spec.ts`
  - vários itens numa chamada; lista vazia ou quantidade fora de 1 a 8 não chamam a porta
- **Pronto quando:** a página de produto continua igual, mandando um item.
- **Arquivos:** `layers/entrega/application/simular-frete.ts`, `layers/entrega/ui/components/SimuladorFrete.vue`, `app/pages/p/[id]/[[slug]].vue`
- **Depende de:** T-1438

### [x] T-1444 · A página `/cart` — 2026-12-02

- **Requisito:** REQ-14-13, REQ-14-14
- **Camada:** ui
- **Teste primeiro:** `layers/carrinho/ui/components/PaginaDoCarrinho.spec.ts` e `tests/e2e/carrinho.spec.ts`
  - quantidade e remoção trazem os totais da API; vazio mostra a busca; erro oferece "Tentar de novo"
  - um CEP calcula o carrinho inteiro
- **Pronto quando:** CA-14-11; "Ir para o carrinho" do minicart leva a `/cart`.
- **Arquivos:** `app/pages/cart.vue`, `layers/carrinho/ui/components/`, `app/assets/css/carrinho.css`, `nuxt.config.ts`
- **Depende de:** T-1443
- **Decisões:** a barra de etapas do P07 entrou; a confirmação de compatibilidade e os produtos sugeridos ficaram em `docs/pendencias.md`. O total não soma o frete.

### [x] T-1445 · Finalizar compra e resumo fixo no celular — 2026-12-02

- **Requisito:** REQ-14-15
- **Camada:** ui
- **Teste primeiro:** `layers/carrinho/ui/components/PaginaDoCarrinho.spec.ts` e `tests/e2e/carrinho.spec.ts`
  - com URL, é um link; sem URL, avisa e oferece o WhatsApp
  - no celular, a barra fica no pé
- **Pronto quando:** `NUXT_PUBLIC_URL_DO_CHECKOUT` troca o destino sem build.
- **Arquivos:** `layers/carrinho/ui/components/ResumoDoCarrinho.vue`, `BarraDoCarrinhoCelular.vue`, `nuxt.config.ts`, `.env.example`
- **Depende de:** T-1444

### [x] T-1446 · A mensagem de contato, do domínio ao adaptador — 2026-12-02

- **Requisito:** REQ-14-16
- **Camada:** domínio
- **Teste primeiro:** `layers/relacionamento/application/enviar-contato.spec.ts` e `layers/relacionamento/adapters/http/http-leads-gateway.spec.ts`
  - campos errados voltam todos, sem chamar a porta; pedido em branco vira `null`
- **Pronto quando:** `POST /contato` com o schema do contrato.
- **Arquivos:** `layers/relacionamento/domain/mensagem-de-contato.ts`, `application/enviar-contato.ts`, `adapters/http/`
- **Depende de:** T-1438

### [x] T-1447 · O mock e o contrato de `POST /contato` — 2026-12-02

- **Requisito:** REQ-14-16
- **Camada:** mock
- **Teste primeiro:** `server/api/mock/contato.post.spec.ts` e `tests/contract/adaptadores.spec.ts`
  - o exemplo é aceito; corpo errado dá 422 com o campo
- **Pronto quando:** operação no `openapi.yaml`, exemplos e documento do endpoint marcados como proposta.
- **Arquivos:** `server/api/mock/contato.post.ts`, `docs/api/`, `tests/contract/_inventario.ts`
- **Depende de:** T-1446

### [x] T-1448 · O formulário de contato — 2026-12-02

- **Requisito:** REQ-14-17
- **Camada:** ui
- **Teste primeiro:** `layers/relacionamento/ui/components/FormularioContato.spec.ts`
  - erros por campo; falha mantém o texto; confirmação substitui o formulário
- **Pronto quando:** usa `Campo` e o verde de ação em "Enviar mensagem".
- **Arquivos:** `layers/relacionamento/ui/components/FormularioContato.vue`
- **Depende de:** T-1446

### [x] T-1449 · A página `/contato` e os links internos — 2026-12-02

- **Requisito:** REQ-14-18
- **Camada:** ui
- **Teste primeiro:** `layers/conteudo/application/metadados-do-contato.spec.ts` e `tests/e2e/contato.spec.ts`
  - canais, formulário, lojas e perguntas no HTML do servidor; "Contato" e "Fale conosco" internos
- **Pronto quando:** CA-14-12; a página entra no sitemap e nas auditorias.
- **Arquivos:** `app/pages/contato.vue`, `app/assets/css/contato.css`, `server/routes/sitemap.xml.ts`, `docs/api/examples/navegacao.json`
- **Depende de:** T-1448
- **Decisões:** as perguntas são as seis primeiras da política de perguntas frequentes.

### [x] T-1450 · O favicon do site — 2026-12-02

- **Requisito:** REQ-14-19
- **Camada:** ui
- **Teste primeiro:** `tests/infra/favicon.spec.ts`
  - os links estão em `app.head`; cada arquivo existe em `public/`; o manifesto aponta para ícones que existem
- **Pronto quando:** a aba do navegador mostra o pneu do logotipo, também na 404.
- **Arquivos:** `nuxt.config.ts`, `public/favicon.svg`, `public/favicon.ico`, `public/apple-touch-icon.png`, `public/icon-192.png`, `public/icon-512.png`, `public/site.webmanifest`
- **Depende de:** T-1434

---

## Pendências

- [cliente D11] **Contratos de conta e contato são propostas.** `/conta/**` e `POST /contato` esperam o TI (ADR 0015, `docs/pendencias.md`).
- [cliente D12] **URL do checkout.** Sem `NUXT_PUBLIC_URL_DO_CHECKOUT`, "Finalizar compra" só avisa.
- [cliente D15] **Mapa contata o Google ao carregar.** Com o mapa direto (T-1431), o navegador fala com o Google antes de qualquer ação nas páginas de loja e no hub. Confirmar com o jurídico do cliente.
- [encerrada: arquivos listados para o dev apagar] **Ícones sem uso.** `app/assets/icons/mdi/atv.svg` e `bulldozer.svg` ainda entram no sprite.
