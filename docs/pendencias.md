# Pendências da entrega

Lista consolidada das seções "Pendências" dos `tasks.md` (T-1316, REQ-13-16). Todo item de lá começa com um destino:

- `[task T-xxxx]`: uma task resolve ou cobre o item; pode ser uma task já feita (o item ficou resolvido por ela) ou uma task do **backlog pós-entrega**, abaixo;
- `[cliente Dn]`: decisão que só o cliente (ou o TI dele, ou a liveSEO) pode tomar; as dúvidas estão na seção 10 do [PRD](prd.md);
- `[encerrada: motivo]`: resolvida, obsoleta ou aceita como limitação documentada.

O texto original de cada pendência continua no `tasks.md` do módulo; aqui fica o resumo. `tests/infra/specs.spec.ts` reprova pendência sem destino, dúvida que não está no PRD e task que não existe.

## Resumo

| Destino | Pendências |
|---|---|
| Dúvida do cliente | 101 |
| Task do backlog pós-entrega | 31 |
| Resolvida por task já existente | 19 |
| Encerrada | 65 |
| **Total** | **216** |

## Dúvidas do cliente

| # | Dúvida | Afeta | Pendências |
|---|---|---|---|
| [D1](#d1) | Autenticação da API (sessão por cookie, token, nada para leitura)? | Cliente HTTP, carrinho | 3 |
| [D2](#d2) | Padrão final de URL de produto e de categoria (id numérico, slug ou os dois)? | Módulo de rotas | 3 |
| [D3](#d3) | Regra de frete grátis por região e valor: vem pronta por produto ou o frontend monta o texto? | Contrato de produto | 1 |
| [D4](#d4) | Avaliações: a API entrega as da Trustvox ou o frontend embute o widget? | Contexto Avaliações | 2 |
| [D5](#d5) | Comparar: quais linhas, INMETRO em notas A a G, regra do "Qual escolher"? | Módulo 08 | 5 |
| [D6](#d6) | Vitrine da loja física: de onde vêm os produtos e os preços de loja? | Contrato de loja | 2 |
| [D7](#d7) | UTV no menu: qual aro está errado? | Navegação | 1 |
| [D8](#d8) | Hospedagem: onde a imagem de produção roda (contêiner com Node 22?), se há CDN na frente e se ela deve guardar também o 404 das rotas com `cache-control` (`/ajuda/**`, `/sobre-nos`)? | Implantação, cache | 5 |
| [D9](#d9) | O carrossel de Marcas da Home deve girar sozinho a cada 5 s, com botão de pausa, como no protótipo? Hoje é manual, como pede `docs/testing.md`. | Home, `Carrossel` do kernel | 3 |
| [D10](#d10) | SEO, com a liveSEO: `noindex` da listagem filtrada e do Comparar com `?p`; preço do JSON-LD (à vista ou parcelado); `Organization` e `WebSite` na Home; `VideoObject` no Sobre nós? | Metadados e JSON-LD | 5 |
| [D11](#d11) | Contrato, com o TI: os ajustes propostos ao backend listados em `docs/pendencias.md` (campos novos, formatos a confirmar, tempo limite das chamadas)? | Adaptadores, mock, `docs/api/` | 26 |
| [D12](#d12) | Textos fixos e links sem destino: os textos que hoje estão no frontend e as URLs que faltam (checkout, oficina conveniada), listados em `docs/pendencias.md`? | Moldura, produto, carrinho, Home, políticas, Comparar | 10 |
| [D13](#d13) | Conteúdo e artes que faltam: banners para celular, fotos de fachada em alta, textos da liveSEO de três lojas, textos alternativos, vídeo do produto e selo de garantia, correções de texto na API? | Lojas, Sobre nós, produto, políticas | 8 |
| [D14](#d14) | Comportamentos que mudam o que foi validado (Home parcial na falha, índice `/ajuda`, vitrine com página de detalhe, 404 da loja, alvo de 44 px no telefone da loja…), listados em `docs/pendencias.md`? | Várias telas | 11 |
| [D15](#d15) | Consentimento de cookies por categoria (LGPD): o jurídico exige algo além do aviso com aceite? | Aviso de cookies | 2 |
| [D16](#d16) | Marcas: a Constellation continua sendo vendida? Há textos e perguntas por marca? O link "Entrega em oficina conveniada" do rodapé também sai? | Páginas de marca, rodapé | 3 |
| [D17](#d17) | Blog: fica o H1 do site atual ("Blog TireShop: tudo sobre pneus, manutenção e automobilismo") ou o nome "Guia do Pneu" dos wireframes? Quem são os autores, com foto, credencial e bio? | Páginas do blog | 2 |
| [D18](#d18) | Blog, com o TI: o corpo do artigo vem em blocos (como as políticas) ou em HTML? Como e quando os cerca de 150 artigos atuais migram para a API, e o que fazer com os slugs repetidos ou digitados errado no sitemap de hoje? | Contrato do blog, redirecionamentos | 2 |
| [D19](#d19) | Blog: quem modera as avaliações e em que prazo; qual anti-spam (reCAPTCHA?); por quanto tempo o e-mail do visitante é guardado e qual o texto de privacidade? | Avaliações do blog, LGPD | 2 |
| [D20](#d20) | Medição, com o jurídico: o texto do aviso e da política de privacidade cobre Analytics, anúncios e gravação de sessão? | Aviso de cookies, política | 1 |
| [D21](#d21) | Checkout: em que domínio fica, quem implementa o `purchase` e como recebe o consentimento? | Conversão de compra | 1 |
| [D22](#d22) | Quais terceiros continuam: Criteo, remarketing `1050722567`, Clarity? Quem administra o contêiner do GTM? | Contêiner do GTM | 1 |
| [D23](#d23) | Landing pages: conteúdo definitivo da LP modelo, outras LPs e quando podem ser indexadas? | Landing pages (`/lp/{slug}`) | 2 |

### D1

- [01-shared-kernel](../specs/01-shared-kernel/tasks.md) · **Autenticação da API (D1).** O `ClienteHttp` repassa cookie e nada mais. Se o backend exigir token, muda só a T-0103 e a T-0118.
- [06-carrinho](../specs/06-carrinho/tasks.md) · **Sessão e autenticação (D1).** O frontend assume cookie `HttpOnly` definido pelo backend na primeira chamada. Se for token, mudam o `ClienteHttp` e a T-0605.
- [13-seo-a11y-entrega](../specs/13-seo-a11y-entrega/tasks.md) · **Autenticação da API (D1).** A prova da troca de backend usa cookie de sessão; com token, refazer a T-1312.

### D2

- [01-shared-kernel](../specs/01-shared-kernel/tasks.md) · **Caminhos legados.** `resolverRota` reconhece o padrão do site atual (`/1/5/…`) mas não sabe o destino; a consulta à API prevista no ADR 0008 depende da decisão D2.
- [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) · **D2 do PRD** (URL final do produto): a página aceita `/p/{id}` com ou sem slug e a canônica usa o slug oficial.
- [05-busca-pneu](../specs/05-busca-pneu/tasks.md) · **Slug da medida.** `225/45 R17` → `225-45-r17` é o padrão do protótipo; a forma final é do cliente (D2). Aro com vírgula (`17,5`) e com letra (`16C`) ainda não têm slug definido.

### D3

- [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) · **D3 do PRD** (texto do frete grátis): hoje montado a partir de `freteGratis.regiao` e `valorMinimo`.

### D4

- [07-avaliacoes](../specs/07-avaliacoes/tasks.md) · **D4 do PRD.** A API entrega as avaliações ou o frontend embute o widget da Trustvox? Tudo aqui supõe a API; se mudar, troca-se só o adaptador (ADR 0012).
- [07-avaliacoes](../specs/07-avaliacoes/tasks.md) · **Legenda "pela Trustvox".** O texto é fixo no componente, como no protótipo. Se a origem mudar, vira campo do contrato.

### D5

- [08-comparar](../specs/08-comparar/tasks.md) · **D5 do PRD.** Linhas finais da tabela, INMETRO em notas de A a G e a regra do "Qual escolher". Hoje as linhas seguem a ficha do site e o resumo é ilustrativo.
- [08-comparar](../specs/08-comparar/tasks.md) · **Máximo de 4 e medidas diferentes.** O protótipo aceita medidas diferentes, com aviso. Pergunta 4 da seção 8 do `09-paginas-internas.md`, ainda sem resposta do cliente.
- [08-comparar](../specs/08-comparar/tasks.md) · **Linha "Frete e prazo".** O protótipo mostrava "Chega em 3 a 5 dias úteis (simulação por CEP)" em todas as colunas. Aqui a linha é só "Frete" (regra de frete grátis do produto): o prazo depende de CEP e é do contexto Entrega.
- [08-comparar](../specs/08-comparar/tasks.md) · **Texto do cabeçalho.** "Compare de 2 a 4 pneus da mesma medida" convive com o aviso de medidas diferentes. Rever junto com a pergunta 4.
- [08-comparar](../specs/08-comparar/tasks.md) · **Sem estoque no Comparar.** O protótipo não previa. Premissa: preço "—", fora do melhor preço e "Avise-me" no lugar do Comprar.

### D6

- [12-lojas](../specs/12-lojas/tasks.md) · **Origem da vitrine (D6 do PRD).** Os 4 produtos e os preços de loja são exemplo (`ilustrativo.vitrine: true`). Falta o cliente dizer de onde vêm.
- [12-lojas](../specs/12-lojas/tasks.md) · **Preço de loja vem pronto.** No protótipo o preço da loja era calculado no template (10x e 6% à vista sobre o preço do site). Aqui o frontend não calcula: mostra `parcelas`, `valorParcela` e `aVista` de `vitrine[]`. O rótulo "N% de desconto em compras na loja" usa `descontoPercentual`.

### D7

- [02-conteudo-navegacao](../specs/02-conteudo-navegacao/tasks.md) · **UTV no menu (D7).** O contrato traz UTV só com o aro 15; aguardando o cliente dizer qual aro está errado.

### D8

- [00-fundacao](../specs/00-fundacao/tasks.md) · **Hospedagem (premissa P6 do PRD).** O CI ficou no GitHub Actions (ADR 0014). O provedor de hospedagem continua a confirmar com o TI; a T-1318 só publica a imagem.
- [10-politicas](../specs/10-politicas/tasks.md) · **Cache das políticas (T-1012).** O `routeRules` de `/ajuda/**` manda só o cabeçalho `cache-control: public, s-maxage=86400, stale-while-revalidate`, para a CDN/proxy da hospedagem. O cache interno do Nitro (`swr`) quebra o SSR com a `apiBase` relativa do mock (ver Decisões da T-1012). Quando a API real (URL absoluta) entrar, dá para reavaliar o `swr` do Nitro; e convém o líder técnico confirmar se a CDN deve guardar também o 404 (o cabeçalho vale para toda resposta da rota).
- [11-institucional](../specs/11-institucional/tasks.md) · **Cache do Sobre nós (T-1108).** `/sobre-nos` manda `cache-control: public, s-maxage=86400, stale-while-revalidate` para a CDN; o `swr` do Nitro não foi usado pelo mesmo motivo das políticas (Pendências do módulo 10).
- [13-seo-a11y-entrega](../specs/13-seo-a11y-entrega/tasks.md) · **Hospedagem (P6).** Onde a imagem do GHCR roda continua a confirmar com o TI.
- [13-seo-a11y-entrega](../specs/13-seo-a11y-entrega/tasks.md) · **Formato e peso das imagens.** `srcset` e CDN de imagem ficam para o TI decidir.

### D9

- [01-shared-kernel](../specs/01-shared-kernel/tasks.md) · **Carrossel de Marcas com rotação automática.** O protótipo (`ui/js/site.js`) e o `tools/hifi/verify.py` abrem uma exceção: o carrossel de Marcas anda sozinho a cada 5 s, com botão de pausa (pedido do cliente). O [docs/testing.md](testing.md) e o shared kernel dizem "nenhum carrossel anda sozinho". Aqui o `Carrossel` não tem rotação automática; confirmar com o cliente antes do módulo 09 (Home) e, se a exceção valer, abrir task lá com pausa, parada no foco e respeito a `prefers-reduced-motion` (WCAG 2.2.2).
- [09-home](../specs/09-home/tasks.md) · **Marcas com rotação automática no protótipo.** `home.html.j2` usa `data-autoplay="5000"` com botão de pausa no carrossel de marcas; `docs/testing.md` diz "nenhum carrossel anda sozinho". Seguimos o `testing.md` (carrossel manual). Confirmar com o cliente se a rotação das marcas era desejada.
- [13-seo-a11y-entrega](../specs/13-seo-a11y-entrega/tasks.md) · **Carrossel de Marcas com rotação automática.** Segue o que o módulo 09 decidir com o cliente.

### D10

- [03-catalogo-listagem](../specs/03-catalogo-listagem/tasks.md) · Regra de `noindex` para páginas filtradas: validar com a liveSEO (U3 da arquitetura da informação).
- [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) · **Preço no JSON-LD.** Usamos o preço à vista em `offers.price`. Validar com a liveSEO (à vista ou total parcelado).
- [08-comparar](../specs/08-comparar/tasks.md) · **`noindex` com `?p`.** Premissa nossa; validar com a liveSEO.
- [09-home](../specs/09-home/tasks.md) · **`Organization` e `WebSite` no JSON-LD da Home.** Não estão no RNF-01 nem no ADR 0011. Perguntar à liveSEO.
- [11-institucional](../specs/11-institucional/tasks.md) · **`VideoObject` no JSON-LD.** A liveSEO não pediu. Avaliar com ela; exigiria data de publicação e duração no contrato.

### D11

- [16-blog](../specs/16-blog/tasks.md) · **Contrato do blog é proposta.** `/blog/**` ([blog.md](api/endpoints/blog.md)) espera o TI.
- [18-blog-geo](../specs/18-blog-geo/tasks.md) · **Contrato do blog, pedidos de GEO.** `resumoDoTexto` no `Artigo`, e `website` e `renderizadoEm` no `EnvioDeAvaliacao` (com 422 em `nome`, `comentario` e `geral`) são propostas ([blog.md](api/endpoints/blog.md), Histórico).
- [01-shared-kernel](../specs/01-shared-kernel/tasks.md) · **Tempo limite padrão de 8 s** é premissa nossa; validar com o TI.
- [02-conteudo-navegacao](../specs/02-conteudo-navegacao/tasks.md) · **Como saber qual item do menu é mega menu.** O protótipo decide pelo rótulo ("Lojas Físicas", "Marcas"). Aqui a decisão é pelo destino (`tipoDoItemDeMenu`). Proposta ao TI: um campo `tipo` (`link`, `lojas`, `marcas`) em `menu[]`; seria mudança de contrato (a seção 5 do `AGENTS.md`).
- [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) · **Relacionados no mock completam com outros departamentos.** A regra do contrato é "mesmo aro e departamento; se faltar, completa com o departamento". Pick-ups e SUVs só tem 3 produtos no mock, então o 3016 recebe também pneus de carro para chegar aos 4 cards do protótipo. Confirmar com o TI o que a API faz quando o departamento não tem 4.
- [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) · **Giro com menos de 12 quadros.** O `openapi.yaml` diz `minItems: 2` em `giro360.quadros`; o endpoint e o domínio dizem 12 a 36. Hoje o mapper trata giro fora de 12 a 36 como "sem giro" (mostra a foto). Alinhar o `openapi.yaml` (12) com o TI.
- [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) · **Marca sem categoria.** O link da marca na cabeça usa `rotas.categoria(marca.slug)`; no mock só a Hankook tem categoria (Yokohama e Nexen dão 404). O backend real precisa ter a categoria de cada marca, ou mandar o link. **No mock, resolvido pela T-1504.**
- [05-busca-pneu](../specs/05-busca-pneu/tasks.md) · **`GET /busca/veiculos` é proposta.** Validar com o TI o formato (fabricante → modelo → versões com ano e medidas) e de onde vem a base. Afeta T-0503, T-0505, T-0506, T-0509 e um caso da T-0513.
- [05-busca-pneu](../specs/05-busca-pneu/tasks.md) · **Campos da aba de veículo.** O protótipo mostra Marca, Modelo, Ano e Versão. O contrato proposto entrega versão e ano juntos e uma lista de medidas por versão; por isso a spec usa Marca, Modelo, "Versão e ano" e Medida. O `catalogo.md` do domínio fala em "fabricantes, modelos, anos". Alinhar os três quando o contrato for validado.
- [05-busca-pneu](../specs/05-busca-pneu/tasks.md) · **Destino da busca só por aro.** As categorias de aro são por departamento (`carros-aro-17`), e `/busca/medidas` não diz o departamento nem o slug de destino. Premissa da T-0504: a busca só por aro leva à categoria de aro de Carros. Proposta ao TI: `/busca/medidas` devolver o destino de cada medida e de cada aro, ou existir uma categoria de aro sem departamento.
- [06-carrinho](../specs/06-carrinho/tasks.md) · **"com 5% de desconto".** O texto do total à vista no protótipo cita o percentual, mas `totais.aVista` não traz `descontoPercentual`. A spec mostra o total sem o percentual. Pedir o campo ao backend ou confirmar o texto fixo.
- [06-carrinho](../specs/06-carrinho/tasks.md) · **Como a API diferencia as recusas (422).** O contrato diz que quantidade inválida e produto sem estoque dão 422. A T-0605 assume `erros[].campo` igual a `quantidade` ou `produtoId`. Validar com o TI.
- [07-avaliacoes](../specs/07-avaliacoes/tasks.md) · **Nota com `total` 0 no contrato.** `ResumoDeAvaliacoes.nota` é obrigatória (1 a 5) mesmo sem avaliação; o mock manda 5 e o frontend ignora. Sugestão ao backend: `nota: null` quando `total` é 0.
- [08-comparar](../specs/08-comparar/tasks.md) · **Campos próprios para treadwear, tração, temperatura e construção.** Hoje lidos de `ficha` pelo rótulo, o que quebra se o rótulo mudar. `endpoints/catalogo.md` já oferece campos próprios: vale aceitar.
- [08-comparar](../specs/08-comparar/tasks.md) · **Valor da faceta `marca`: slug ou nome?** O mock e os exemplos de `docs/api/examples/` usam o slug (`hankook`), com o nome no `rotulo`. O frontend só repassa o `valor` que recebe; vale o backend confirmar.
- [08-comparar](../specs/08-comparar/tasks.md) · **Faixa de preço sem máximo.** O contrato diz "min-max" em reais; não diz como é a faixa aberta ("Acima de R$ 550"). O mock usa "550-99999", como o protótipo. Confirmar com o backend.
- [09-home](../specs/09-home/tasks.md) · **Imagem do texto de apoio.** É um arquivo fixo (`/img/banners/seo-q@1x.webp`), não vem da API.
- [09-home](../specs/09-home/tasks.md) · **Tamanho das artes do blog.** A fixture manda 640×360; o protótipo usava 400×241 com `srcset`. O contrato só tem uma imagem por artigo.
- [09-home](../specs/09-home/tasks.md) · **Arte do banner em 1x e 2x.** O protótipo servia `@1x` e `@2x` (`srcset`); o contrato de `/home` traz uma imagem por tela, e a fixture aponta para a `@2x` (1440×320 em 2x pesa mais no celular e no computador comum). Se o backend puder mandar as duas densidades, vale um campo novo (mudança de contrato, seção 5 do AGENTS.md).
- [10-politicas](../specs/10-politicas/tasks.md) · **Texto padrão de contato.** A frase com o horário ("Segunda-Feira à Sexta-Feira das 08:00 às 17:45") está fixa no frontend, como no protótipo. Melhor seria a API mandar `contatoHtml` em todas as políticas; propor ao backend.
- [12-lojas](../specs/12-lojas/tasks.md) · **Horário estruturado.** `horario` é texto livre ("Segunda a Sexta das 08:00 às 18:00"). Para `openingHoursSpecification` no JSON-LD, o contrato precisa de dias e horas em campos; propor ao backend.
- [12-lojas](../specs/12-lojas/tasks.md) · **Mapa do hub.** `HubDeLojas` não tem campo de mapa: a URL de incorporação ("TireShop Autocenter" no Google Maps) fica fixa no frontend. Propor o campo `mapa` no contrato.
- [12-lojas](../specs/12-lojas/tasks.md) · **"Três jeitos de comprar".** Texto fixo no frontend, inclusive "frete grátis para o Sul e o Sudeste acima de R$ 1.000" e o link do regulamento. Deveria vir da API (premissa P5 do PRD); propor um campo no hub.
- [12-lojas](../specs/12-lojas/tasks.md) · **FAQ do hub sem botão de WhatsApp.** Quando o hub não tiver texto de apoio, o FAQ mostra a frase do protótipo sem o botão com o WhatsApp do e-commerce (o hub não tem esse número no contrato).
- [13-seo-a11y-entrega](../specs/13-seo-a11y-entrega/tasks.md) · **Sitemap de produtos.** Falta endpoint que liste os produtos; o sitemap sai sem as páginas de produto.
- [21-landing-page](../specs/21-landing-page/tasks.md) · **Contrato `GET /paginas/{slug}` (proposta P5).** O backend confirma o formato dos blocos e o CMS onde o cliente os monta.

### D12

- [02-conteudo-navegacao](../specs/02-conteudo-navegacao/tasks.md) · **Itens com `href` nulo.** "Aros" e "Todos os aros" vêm sem destino. A spec não os renderiza. Confirmar com o cliente se devem apontar para as páginas do site atual.
- [02-conteudo-navegacao](../specs/02-conteudo-navegacao/tasks.md) · **Textos fixos da moldura que não estão no contrato.** O parágrafo da marca no rodapé ("Pneus novos com nota fiscal…"), o título e o apoio da newsletter, o texto do aviso de cookies e a lista de formas de pagamento estão escritos no protótipo. O `relacionamento.md` diz que o texto de consentimento ao lado do formulário "vem da navegação", mas `navegacao.json` não tem esse campo. Decidir: incluir em `/navegacao` (premissa P5) ou manter fixo no frontend.
- [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) · **Link "(como funciona)" da oficina conveniada.** Aponta para `https://www.tireshop.com.br/EntregaLojaFisica` (o do protótipo, no site atual). Falta o cliente dizer a página nova; enquanto isso, a URL está fixa na página do produto.
- [05-busca-pneu](../specs/05-busca-pneu/tasks.md) · **Medida digitada que não tem produto.** A spec responde com a mensagem "sem produto" quando as opções estão carregadas. Confirmar o texto com o cliente.
- [14-qa](../specs/14-qa/tasks.md) · **URL do checkout.** A página `/cart` existe; o checkout é de outro sistema. Falta a URL (`NUXT_PUBLIC_URL_DO_CHECKOUT`) e como ele recebe o carrinho. Sem ela, "Finalizar compra" avisa que o pagamento não está ligado.
- [14-qa](../specs/14-qa/tasks.md) · **Contratos propostos.** `/conta/**` e `POST /contato` são propostas ([conta.md](api/endpoints/conta.md), [relacionamento.md](api/endpoints/relacionamento.md)): sessão, migração de senhas do site atual, página de redefinição de senha, destino das mensagens e limite de envios dependem do TI.
- [14-qa](../specs/14-qa/tasks.md) · **O que a área nova ainda não faz.** Busca do endereço pelo CEP, filtro de pedidos por período, compatibilidade com o veículo no carrinho, produtos sugeridos no carrinho e reCAPTCHA no contato (falta a chave do cliente).
- [06-carrinho](../specs/06-carrinho/tasks.md) · **Comprar com 8 unidades já no carrinho.** O protótipo trava em 8 em silêncio e ainda diz "Adicionado". Aqui o minicart abre com o erro de quantidade máxima. Confirmar o texto com o cliente.
- [08-comparar](../specs/08-comparar/tasks.md) · **Texto do estado vazio.** O protótipo dizia 'ou use "Comparar" nos pneus da listagem', o que contradiz o pedido de 23/11 (não há caixa nos cards). O texto ficou só "Marque os pneus na lista acima."; confirmar com o cliente.
- [09-home](../specs/09-home/tasks.md) · **Títulos e links fixos.** Os títulos das seções ("Ofertas da semana", "Cinco lojas físicas, do Rio Grande do Sul a São Paulo", "Guia do Pneu"…), o destino de "Ver todas as promoções", de "Ver todos os artigos" e de "Ver oficinas conveniadas" não estão no contrato de `/home`. Hoje são texto do frontend; os dois últimos não têm destino no protótipo (`#`). Decidir se viram campos da API (premissa P5 do PRD: conteúdo editável).
- [10-politicas](../specs/10-politicas/tasks.md) · **Linha da data.** O protótipo mostra "Texto do site no ar, capturado em 29/10/2026", que só faz sentido no protótipo. Aqui a linha vira "Atualizado em {data}", a partir de `atualizadoEm`. Confirmar o texto com o cliente.
- [10-politicas](../specs/10-politicas/tasks.md) · **Rodapé do menu.** O texto do protótipo ("A equipe atende de segunda a sexta, das 8h às 17h45") virou "Atendimento: {horário da navegação}", para não fixar o horário duas vezes no frontend. Confirmar com o cliente.

### D13

- [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) · Vídeo do produto (RT50) e selo de garantia de preço (RT47): sem conteúdo; ficam para quando existir.
- [10-politicas](../specs/10-politicas/tasks.md) · **Título de Trocas e Devoluções (RT70).** O H1 é o do site. A frase sugerida ("Mudou de ideia ou comprou o pneu errado? Veja como resolver.") entra quando o cliente trocar o `titulo` na API; não há código a mudar.
- [11-institucional](../specs/11-institucional/tasks.md) · **Contato dentro do Estoque.** No protótipo, o último parágrafo do estoque ("Caso tenha alguma dúvida…") fica em uma caixa de destaque, escolhido por posição. O contrato não marca esse parágrafo. Hoje ele sai como parágrafo comum; para manter a caixa, o backend deve mandá-lo como bloco `aviso`. Propor a mudança de conteúdo.
- [11-institucional](../specs/11-institucional/tasks.md) · **Texto alternativo das fotos do estoque** vem da API ("Estoque da TireShop, foto 1"). Pedir ao cliente descrições melhores.
- [11-institucional](../specs/11-institucional/tasks.md) · **Nome da loja de Ribeirão Preto.** O site escreve "RIBERÃO"; o protótipo corrigiu. O frontend não corrige texto: o dado da API precisa vir certo.
- [12-lojas](../specs/12-lojas/tasks.md) · **Artes de banner para celular (800×400).** Hoje `imagemCelular` é nulo em todas; a faixa de 1600×250 fica com 112 px de altura e pouco legível em 390 px. Pedido ao cliente em 12/11.
- [12-lojas](../specs/12-lojas/tasks.md) · **Textos da liveSEO para Joinville, Novo Hamburgo e Ribeirão Preto.** Enquanto não chegam, essas lojas mostram o FAQ.
- [12-lojas](../specs/12-lojas/tasks.md) · **Fotos de fachada.** As atuais têm 525 px, e Ribeirão Preto repete a de São Paulo. Aguardando as fotos em alta.

### D14

- [02-conteudo-navegacao](../specs/02-conteudo-navegacao/tasks.md) · **Marcas sem página.** No protótipo, marca sem página leva a `home.html#marcas`; no contrato vem `href: null`, e aqui fica só o logotipo. Confirmar. **No mock, todas as marcas têm página desde a T-1505.**
- [05-busca-pneu](../specs/05-busca-pneu/tasks.md) · **Aba "Por aro" exige a medida.** No protótipo o campo "Largura / altura" é obrigatório; a busca só por aro acontece quando o aro não tem medida listada. Confirmar com o cliente se "só o aro" deve ser permitido sempre.
- [09-home](../specs/09-home/tasks.md) · **Falha de `GET /home`.** Sem ela não há H1 nem metadados; a página mostra a tela de erro. Se o cliente preferir a Home parcial, é mudança de requisito.
- [09-home](../specs/09-home/tasks.md) · **Telefone do cartão de loja com 22 px de altura.** `.ts-loja__tel` (CSS do protótipo) é link de texto em `inline-block`; os invariantes ganharam a exceção (o `verify.py` do protótipo não media links de texto). Se o cliente quiser 44 px em todo alvo de toque, é mudança de CSS do cartão validado.
- [10-politicas](../specs/10-politicas/tasks.md) · **Página `/ajuda`.** Não existe. Se o cliente quiser um índice das políticas, é task nova.
- [11-institucional](../specs/11-institucional/tasks.md) · **Layout guiado por regra, não por posição.** O protótipo monta as faixas pelo índice das seções (`secoes[0]` a `secoes[3]`). Aqui a regra é geral (texto da seção, depois o vídeo dela, duas colunas por linha). Se o cliente acrescentar ou tirar seções, a página se reorganiza; validar o resultado com ele.
- [11-institucional](../specs/11-institucional/tasks.md) · **Autoplay.** O protótipo abria o player com `?autoplay=1`; o kernel (`CapaDeVideo`, T-0117) não. Hoje o toque troca a capa pelo player e a pessoa toca de novo no play do YouTube. Se o cliente quiser o vídeo começando direto, é uma linha no kernel (o CA-11-03 continua valendo).
- [12-lojas](../specs/12-lojas/tasks.md) · **Nome do produto na vitrine sem link.** Um link para a página do produto levaria ao e-commerce e quebraria a regra do link único. Decidir com o cliente se a vitrine pode ter página de detalhe.
- [12-lojas](../specs/12-lojas/tasks.md) · **Links do texto da liveSEO.** Os textos de Curitiba, de São Paulo e do hub têm links para categorias do e-commerce e falam em comprar "no site". Foram mantidos por serem texto validado; o cliente decide se ficam. A T-1227 deixa esse bloco fora da regra do link único.
- [12-lojas](../specs/12-lojas/tasks.md) · **Política de Privacidade no rodapé da loja.** É um link para uma página com o layout do e-commerce. Mantido como no protótipo; avaliar uma versão da política no layout `loja`.
- [12-lojas](../specs/12-lojas/tasks.md) · **Página de não encontrado da loja.** Sem loja, não há contatos de loja para montar o layout `loja`; o 404 usa a página de não encontrado do site. Confirmar com o cliente.

### D15

- [17-medicao](../specs/17-medicao/tasks.md) · **Mapa das lojas.** Com o consentimento de medição, o mapa continua contatando o Google antes da escolha.
- [13-seo-a11y-entrega](../specs/13-seo-a11y-entrega/tasks.md) · **Consentimento de cookies de terceiros.** Um consentimento por categoria não está no escopo; confirmar com o jurídico. Desde 02/12/2026 (T-1431, ADR 0012) o mapa das páginas de loja e do hub aparece direto, como no protótipo: o navegador contata o Google (e recebe os cookies dele) ao carregar a seção, antes de qualquer ação. Ponto de LGPD e cookies para o cliente aceitar.

### D16

- [15-marcas](../specs/15-marcas/tasks.md) · **Constellation.** O site atual tem `/3/47/Constellation`; a marca não está no menu e a URL fica em 404.
- [15-marcas](../specs/15-marcas/tasks.md) · **Textos das marcas.** As 16 páginas novas não têm texto de apoio nem perguntas frequentes.
- [15-marcas](../specs/15-marcas/tasks.md) · **Oficina conveniada no rodapé.** O link "Entrega em oficina conveniada" continua no rodapé.

### D17

- [16-blog](../specs/16-blog/tasks.md) · **Nome e textos do blog.** H1 de produção; introduções de categoria provisórias; autor único "TireShop".
- [18-blog-geo](../specs/18-blog-geo/tasks.md) · **Texto da home do blog.** O exemplo é provisório; a liveSEO escreve o texto e escolhe os links. SUV e pick-up, caminhão e agrícola ainda apontam para a loja atual (não há `/c/` deles no site novo).

### D18

- [16-blog](../specs/16-blog/tasks.md) · **Migração dos artigos.** Cerca de 150 artigos precisam estar na API antes da virada: sem eles, o 301 cai em 404.
- [16-blog](../specs/16-blog/tasks.md) · **Slugs fora do formato.** Três artigos de produção têm `_` ou `--`; são redirecionados para a forma com um hífen, e a API precisa publicá-los assim.

### D19

- [16-blog](../specs/16-blog/tasks.md) · **Moderação, anti-spam e LGPD.** Fila de moderação, anti-spam além do campo-isca e prazo de guarda do e-mail.
- [18-blog-geo](../specs/18-blog-geo/tasks.md) · **reCAPTCHA ou Turnstile.** O antispam do frontend (isca `website`, tempo mínimo de 3 s e bloqueio de links) não usa serviço externo; um desafio de verdade depende de o cliente escolher o serviço e do consentimento (RNF-08).

### D20

- [17-medicao](../specs/17-medicao/tasks.md) · **Texto do aviso e da política.** O texto é provisório; a política precisa citar Analytics, anúncios e gravação de sessão.

### D21

- [17-medicao](../specs/17-medicao/tasks.md) · **Compra.** O `purchase` depende do checkout, que é de outro sistema ([tracking.md](tracking.md)).

### D22

- [17-medicao](../specs/17-medicao/tasks.md) · **Contêiner.** Sem o checklist do GTM, nenhuma tag nova lê os eventos; o Clarity precisa ser confirmado.

### D23

- [21-landing-page](../specs/21-landing-page/tasks.md) · **Conteúdo definitivo da LP.** Os textos de `/lp/modelo` são provisórios; o conteúdo da liveSEO e da TireShop entra pela API, sem mudar componente. Ao ficar definitivo, `indexavel: true`.
- [21-landing-page](../specs/21-landing-page/tasks.md) · **LPs indexáveis no sitemap.** Com LP `indexavel: true`, o sitemap precisa de um endpoint que liste as páginas (ex.: `GET /paginas`); hoje nenhuma entra.

## Backlog pós-entrega

Tasks que nasceram da triagem. Não estão em `specs/` porque a entrega exige toda task de lá fechada (REQ-13-16); executar depois da entrega, se o líder técnico concordar, seguindo o mesmo ciclo do [AGENTS.md](../AGENTS.md) (teste primeiro).

### T-1401 · As fixtures do produto 4360 concordam entre vitrine, base, carrinho e detalhe

- **Origem:** [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) · Mock do 4360 (achado no módulo 04); [06-carrinho](../specs/06-carrinho/tasks.md) · Dados de base do mock; [09-home](../specs/09-home/tasks.md) · Vitrine × produto 4360
- **Pronto quando:** a variante sem estoque tem id próprio nos exemplos de `docs/api/examples/` (mudança de contrato de exemplo, seção 5 do AGENTS.md); card, vitrine da Home, carrinho e página do produto mostram o mesmo estado; `pnpm mocks:sincronizar --conferir` passa.

### T-1402 · O mock de `/categorias/{slug}` monta a categoria de qualquer medida conhecida

- **Origem:** [05-busca-pneu](../specs/05-busca-pneu/tasks.md) · O mock só tem quatro categorias
- **Pronto quando:** buscar qualquer medida de `busca-medidas.json` leva a uma listagem do mock, não a 404; caso novo em `server/utils/mock-catalogo.spec.ts`.

### T-1403 · Quadro do giro 360° que falha ao carregar é pulado

- **Origem:** [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) · Quadro do giro que falha
- **Pronto quando:** um teste do visualizador simula um quadro com erro e o giro passa direto para o seguinte, como diz a spec 04.

### T-1404 · Produto com `total` 0 de avaliações não mostra estrelas no card nem `aggregateRating`

- **Origem:** [07-avaliacoes](../specs/07-avaliacoes/tasks.md) · `total` 0 fora da página de produto (módulos 03/04)
- **Pronto quando:** `CardProduto` e `metadados-do-produto.ts` usam a mesma regra de `Produto.temAvaliacao()` (`total > 0`), com teste do caso `{ nota, total: 0 }`.

### T-1405 · O selo "Loja confiável" do rodapé mostra a nota da loja

- **Origem:** [02-conteudo-navegacao](../specs/02-conteudo-navegacao/tasks.md) · Selo "Loja confiável"
- **Pronto quando:** o rodapé recebe a nota de `GET /avaliacoes/resumo` (por prop, sem o Conteúdo importar Avaliações por dentro) e some com a nota quando a chamada falha.
- **Feita** em 02/12/2026, na T-1434.

### T-1406 · O link "Onde encontro a medida?" abre a pergunta da medida na Home

- **Origem:** [05-busca-pneu](../specs/05-busca-pneu/tasks.md) · `#faq-medida` e `#conteudo` na Home; [09-home](../specs/09-home/tasks.md) · Âncora `#faq-medida` (achado na T-0915)
- **Pronto quando:** a pergunta da medida no FAQ da Home tem o id `faq-medida` e abre ao chegar pela âncora; a forma (campo `ancora` no contrato ou regra no frontend) segue a resposta da D11; e2e do link a partir do filtro.

### T-1407 · As setas da faixa de avaliações usam os rótulos do protótipo

- **Origem:** [07-avaliacoes](../specs/07-avaliacoes/tasks.md) · Rótulo das setas
- **Pronto quando:** `FaixaAvaliacoes` passa "Depoimentos anteriores" e "Próximos depoimentos" ao `Carrossel` (que já aceita rótulos) e o teste do componente confere os nomes acessíveis.

### T-1408 · O seletor do Comparar lida com mais de 48 pneus numa medida

- **Origem:** [08-comparar](../specs/08-comparar/tasks.md) · 12 × 48 por página
- **Pronto quando:** com mais de 48 candidatos o seletor oferece "ver mais" (ou busca) em vez de cortar a lista em silêncio; teste do caso de uso `listarCandidatos` e do componente.

### T-1409 · As páginas de erro usam `status`/`statusText` no lugar de `statusMessage`

- **Origem:** [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) · `statusMessage` do 404
- **Pronto quando:** nenhum `createError` do app usa `statusMessage`; os e2e de 404 e 500 continuam passando.

### T-1411 · A mutação mata os sobreviventes do `html-seguro.ts` e o limite sobe para 90%

- **Origem:** [01-shared-kernel](../specs/01-shared-kernel/tasks.md) · Limite da mutação; [01-shared-kernel](../specs/01-shared-kernel/tasks.md) · `html-seguro.ts` com 15 mutantes sobreviventes
- **Pronto quando:** `html-seguro.ts` ganha casos adversariais para as regex de tag, atributo e `href`; `thresholds.break` do Stryker passa a 90 e o `pnpm test:mutacao` passa.

### T-1412 · ESLint e Prettier concordam na forma das tags vazias do Vue

- **Origem:** [01-shared-kernel](../specs/01-shared-kernel/tasks.md) · `vue/html-self-closing` (void) e `vue/html-indent` discordam do Prettier
- **Pronto quando:** a opção de `vue/html-self-closing` (e de `vue/html-indent`, se preciso) bate com o Prettier; `eslint --fix` seguido de `prettier --write` não muda mais nada em `CapaDeVideo.vue` nem em `TextoDeApoio.vue`.

### T-1413 · `tests/infra/**` e `scripts/**` passam pelo typecheck

- **Origem:** [00-fundacao](../specs/00-fundacao/tasks.md) · `tests/infra/
- **Pronto quando:** um erro de tipo de prova em `tests/infra/` reprova `pnpm typecheck` (ou um `vitest --typecheck` no CI), com o caso no `tests/infra/qualidade.spec.ts`.

### T-1414 · O binário do pnpm já vem na imagem `dev`

- **Origem:** [00-fundacao](../specs/00-fundacao/tasks.md) · O pnpm baixa o próprio binário a cada comando
- **Pronto quando:** `bin/pnpm --version` não imprime "Downloading the pnpm … binary"; `scripts/conferir-ambiente.sh` confere.

### T-1415 · Os jobs do CI compartilham a imagem `dev` e os passos repetidos

- **Origem:** [00-fundacao](../specs/00-fundacao/tasks.md) · Jobs sem `actions/setup-node`; [00-fundacao](../specs/00-fundacao/tasks.md) · Repetição entre os jobs
- **Pronto quando:** os passos comuns (checkout, buildx, versão do Node, build da imagem) estão numa action composta em `.github/actions/`, ou a imagem é construída uma vez e reaproveitada; `tests/infra/ci.spec.ts` continua verde e o tempo total do CI é medido antes e depois.

### T-1416 · O dev decide o destino dos verificadores em Python

- **Origem:** [00-fundacao](../specs/00-fundacao/tasks.md) · `validar_contratos.py` não é mais chamado pelo `conferir.sh`; [00-fundacao](../specs/00-fundacao/tasks.md) · Verificadores em dois lugares
- **Pronto quando:** `scripts/handoff/` (e `tools/handoff/` do repositório de discovery) foram apagados ou ficaram documentados como ferramenta manual; nenhum workflow, alvo do `Dockerfile` ou serviço do `compose.yaml` os chama. A IA não apaga: lista para o dev.

### T-1417 · O campo "Marco" das specs segue o roadmap (M0 a M6)

- **Origem:** [00-fundacao](../specs/00-fundacao/tasks.md) · Numeração dos marcos
- **Pronto quando:** todo `specs/NN-*/spec.md` cita um marco que existe na tabela "Marcos" do roadmap.

### T-1418 · O design revisa as exceções de marca e o CSS acrescentado fora do protótipo

- **Origem:** [00-fundacao](../specs/00-fundacao/tasks.md) · `.ts-selo-loja__icone` usa `--ts-acao` fora de botão; [08-comparar](../specs/08-comparar/tasks.md) · CSS fora do protótipo (T-0814)
- **Pronto quando:** o design aprovou (ou mandou trocar) o verde de ação em `.ts-selo-loja__icone` (`EXCECOES_ACAO` do lint de marca) e as quatro regras novas de `comparar.css` da T-0814; a decisão está registrada no ADR 0006 ou no próprio CSS.

### T-1419 · O layout não pede `GET /lojas` duas vezes nem atrasa toda página

- **Origem:** [12-lojas](../specs/12-lojas/tasks.md) · Dois pedidos de `GET /lojas` na Home; [12-lojas](../specs/12-lojas/tasks.md) · Latência do layout
- **Pronto quando:** medido com a API real: a Home faz um pedido de `GET /lojas` só (ou o backend cacheia), e o mega menu não atrasa o SSR das páginas do e-commerce além do orçamento do RNF-03.

### T-1420 · O mock de avaliações tem um banco de depoimentos próprio

- **Origem:** [07-avaliacoes](../specs/07-avaliacoes/tasks.md) · Falta um banco de depoimentos no mock
- **Pronto quando:** `docs/api/examples/_base/avaliacoes.json` traz os 24 textos do protótipo e o mock deixa de repetir os 11 do produto 3084; `pnpm mocks:sincronizar --conferir` passa.

### T-1421 · A faixa de avaliações mostra o esqueleto enquanto carrega nas políticas, no Sobre nós e no hub

- **Origem:** [07-avaliacoes](../specs/07-avaliacoes/tasks.md) · Esqueleto da faixa da loja (seção 5 da spec)
- **Pronto quando:** como na Home: enquanto `useResumoDaLoja()` carrega, a faixa reserva a nota e os depoimentos (seção 5 da spec 07); falha ou sem avaliações, some; teste de componente por estado.

### T-1422 · O aviso de cookies não encobre o foco do teclado

- **Origem:** [13-seo-a11y-entrega](../specs/13-seo-a11y-entrega/tasks.md) · Aviso de cookies cobre o foco do teclado
- **Pronto quando:** com o aviso aberto, todo elemento focado fica visível (a página reserva a altura do aviso); o e2e de teclado roda sem pré-aceitar.

### T-1423 · O LCP volta ao orçamento e o Lighthouse é repetido contra a API real

- **Origem:** [13-seo-a11y-entrega](../specs/13-seo-a11y-entrega/tasks.md) · Lighthouse contra o mock
- **Pronto quando:** LCP até 2,5 s nas três páginas (medido em 02/12 contra o mock, 4G simulado: Home 4,5 s, listagem 4,3 s, produto 4,3 s); medição repetida com a API real e decisão registrada sobre o orçamento virar bloqueante.

### T-1424 · A regressão visual volta a 2% em todas as páginas

- **Origem:** [13-seo-a11y-entrega](../specs/13-seo-a11y-entrega/tasks.md) · Regressão visual acima de 2%
- **Pronto quando:** diferenças com o protótipo corrigidas ou mascaradas com motivo; `tests/visual/_mascaras.ts` sem tolerância acima de 2%.

## Propostas ao backend

Mudanças de contrato que o frontend já usa no mock e que o backend precisa confirmar (e-mail do
cliente de 01/12/2026, módulo 19).

### P1 · `GET /produtos?disponibilidade=em_estoque`

- **Para quê:** o Comparar só mostra pneus com estoque. Hoje o item traz `disponibilidade`
  (`em_estoque` ou `sem_estoque`), e o frontend descarta o que vier sem estoque, mas as contagens
  das facetas e o limite de 48 por página ainda contariam pneus sem estoque.
- **Proposta:** parâmetro opcional e repetível `disponibilidade`; com `em_estoque`, lista e contagens
  só consideram pneus com estoque. Só acrescenta: sem o parâmetro, nada muda. Já está no
  `openapi.yaml`, em `docs/api/endpoints/catalogo.md` e no mock.
- **Se o backend não aceitar:** o frontend segue correto (filtra a lista), mas as opções de medida
  podem listar medidas sem estoque; nesse caso, só a lista vazia avisa.

### P2 · Largura, altura e aro como facetas próprias (opcional)

- **Para quê:** o seletor separa Largura, Altura e Aro a partir do rótulo da faceta `medida`
  ("225/45 R17"), e para filtrar pede à API as medidas inteiras que combinam (dois pedidos).
- **Proposta:** facetas `largura`, `altura` e `aro` (`aro` já existe) filtráveis em conjunto, o que
  dispensa o segundo pedido e o limite de rótulos no pedido. Não é urgente; o contrato atual basta.

### P3 · `GET /blog/artigos?busca=` (módulo 20)

- **Para quê:** a barra lateral do blog novo tem a caixa "Buscar no blog", como nas referências do
  cliente. Hoje não há busca no contrato do blog.
- **Proposta:** parâmetro opcional `busca` (até 80 caracteres): só os artigos com o termo no título
  ou no resumo, sem distinguir acento e caixa; o resto do contrato (`PaginaDeArtigos`, paginação)
  não muda. Só acrescenta. Já está no `openapi.yaml`, em `docs/api/endpoints/blog.md`, no exemplo
  `blog-artigos-busca.json` e no mock.
- **Se o backend não aceitar:** o parâmetro é ignorado e a "busca" devolve a lista comum; a caixa
  teria de sair da barra lateral.

### P4 · `CategoriaResumida.total` (opcional, módulo 20)

- **Para quê:** a lista de categorias da barra lateral mostra quantos artigos cada uma tem, como nas
  referências.
- **Proposta:** campo opcional `total` (inteiro, ≥ 0) em cada categoria de `GET /blog` e
  `GET /blog/categorias`. Só acrescenta.
- **Se o backend não aceitar:** a lista aparece sem os números; nada quebra.

### P5 · `GET /paginas/{slug}`: landing page em blocos

- **Para quê:** montar landing pages de campanha (a primeira é `/lp/modelo`, pneus aro 17, com
  textos provisórios) só com conteúdo, sem mudar componente. Módulo 21.
- **Proposta:** recurso novo que devolve `slug`, `titulo` (o H1), `seo`, `indexavel` e `blocos[]`,
  uma lista ordenada de blocos tipados (`banner`, `abertura`, `beneficios`, `busca`, `vitrine`,
  `marcas`, `lojas`, `avaliacoes`, `texto`, `textoDeApoio`, `perguntas`, `contato`). Os blocos de
  produtos, lojas, avaliações e marcas só marcam o lugar (a vitrine diz a categoria): os dados vêm
  dos endpoints que já existem. Slug inexistente é 404. Só acrescenta: nada do que existe muda. Já
  está no `openapi.yaml` (`PaginaEmBlocos`, `BlocoDaPagina`), em `docs/api/endpoints/conteudo.md`,
  no exemplo `pagina-modelo.json` e no mock.
- **Compatibilidade:** o frontend ignora bloco de tipo que não conhece (ou fora do formato), então
  o CMS pode ganhar um tipo novo antes do frontend sem quebrar a página.
- **Se o backend não aceitar:** as LPs ficam como arquivos no frontend (uma fixture por página), o
  que exige deploy a cada mudança de conteúdo.

## Resolvidas por tasks já existentes

| Módulo | Pendência | Task |
|---|---|---|
| [02-conteudo-navegacao](../specs/02-conteudo-navegacao/tasks.md) | Mega menu de Lojas | T-1215 |
| [13-seo-a11y-entrega](../specs/13-seo-a11y-entrega/tasks.md) | Página de não encontrado | T-1301 |
| [13-seo-a11y-entrega](../specs/13-seo-a11y-entrega/tasks.md) | Tolerância da regressão visual | T-1310 |
| [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) | Descrição do produto fora da lista branca. Resolvida na T-0409: o `openapi.yaml` já lista `table, thead,… | T-0409 |
| [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) | Limite de 1 a 8. Resolvida na T-0421: o Carrinho publica `QUANTIDADE_MINIMA`/`QUANTIDADE_MAXIMA` e a… | T-0421 |
| [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) | `Email`. Resolvida na T-0408: reutilizado o da newsletter | T-0408 |
| [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) | Numeração dos plugins. Resolvida na T-0416: `14.entrega.ts`; Relacionamento reaproveita `16.relacionamento.ts` | T-0416 |
| [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) | Regressão visual (T-0431) | T-1310 |
| [06-carrinho](../specs/06-carrinho/tasks.md) | Subtotal por linha | T-0609 |
| [06-carrinho](../specs/06-carrinho/tasks.md) | Leitor de `ProdutoResumo` publicado pelo Catálogo. Resolvida na T-0604: `lerProdutoResumo` | T-0604 |
| [06-carrinho](../specs/06-carrinho/tasks.md) | O contrato ganhou `itens[].subtotalAVista` (26/11), calculado pelo backend: o minicart pode voltar a… | T-0609 |
| [01-shared-kernel](../specs/01-shared-kernel/tasks.md) | `Paginacao` sem reticências (era a T-1410 do backlog) | T-1614 |
| [09-home](../specs/09-home/tasks.md) | "Ver todos os artigos" leva a `/blog` | T-1624 |
| [08-comparar](../specs/08-comparar/tasks.md) | Mock de `/produtos` com `porPagina=48` | T-0806 |
| [08-comparar](../specs/08-comparar/tasks.md) | Regressão visual (T-0815) | T-1310 |
| [09-home](../specs/09-home/tasks.md) | Contexto Lojas antes da Home | T-0911 |
| [09-home](../specs/09-home/tasks.md) | Regressão visual (T-0915) | T-1310 |
| [11-institucional](../specs/11-institucional/tasks.md) | Cartões das lojas dependem do módulo 12 | T-1215 |
| [12-lojas](../specs/12-lojas/tasks.md) | Redutores de payload de Lojas sem uso ainda | T-1226 |

## Encerradas

| Módulo | Encerradas |
|---|---|
| [00-fundacao](../specs/00-fundacao/tasks.md) | 25 |
| [01-shared-kernel](../specs/01-shared-kernel/tasks.md) | 3 |
| [02-conteudo-navegacao](../specs/02-conteudo-navegacao/tasks.md) | 3 |
| [03-catalogo-listagem](../specs/03-catalogo-listagem/tasks.md) | 1 |
| [04-catalogo-produto](../specs/04-catalogo-produto/tasks.md) | 3 |
| [05-busca-pneu](../specs/05-busca-pneu/tasks.md) | 1 |
| [06-carrinho](../specs/06-carrinho/tasks.md) | 2 |
| [07-avaliacoes](../specs/07-avaliacoes/tasks.md) | 7 |
| [08-comparar](../specs/08-comparar/tasks.md) | 5 |
| [09-home](../specs/09-home/tasks.md) | 2 |
| [10-politicas](../specs/10-politicas/tasks.md) | 4 |
| [11-institucional](../specs/11-institucional/tasks.md) | 2 |
| [12-lojas](../specs/12-lojas/tasks.md) | 5 |
| [13-seo-a11y-entrega](../specs/13-seo-a11y-entrega/tasks.md) | 2 |

### 00-fundacao

- Aplicar o ruleset: aplicado; o ruleset "Protege a main" está ativo (conferido em 01/12).
- Tempo do job E2E: a suíte não passou de 10 min; a disputa entre workers foi resolvida na T-0120.
- Valida contra `mocks/fixtures`, não `docs/api/examples`: decisão registrada; `mocks:sincronizar --conferir` roda no CI.
- `ajv-formats` entrou: dependência instalada e em uso.
- Núcleo puro + invólucro fino: os e2e rodam contra o servidor Nuxt de verdade e usam `_falha` do mock.
- `@types/node` estava faltando: dependência instalada.
- `mocks/fixtures/` saiu do Prettier: decisão registrada no `.prettierignore`.
- `ui/` precisou ser registrada como pasta de componentes em cada `nuxt.config.ts` de layer: feito nas 8 layers.
- `import.meta.glob` com caminho absoluto ("/app/...") funcionava no Vitest isolado e falhava…: corrigido; os e2e passaram a rodar contra o servidor Nuxt de verdade.
- Comentário de `<!-- eslint-disable -->` dentro de `<template>` vira nó real no HTML: movido para `eslint.config.mjs`.
- Peso do sprite:: otimização sem requisito que a peça; aceita como está.
- Lint de marca é line-based, não um parser de CSS completo: limitação aceita; o parse leve basta para o CSS do projeto.
- `fs.globSync` com `exclude`:: corrigido com `.filter()`.
- `no-restricted-imports` em vez de `import-x/no-restricted-paths`: decisão registrada.
- Um bloco de config por (contexto × pasta), não um por regra: decisão registrada.
- Aviso "Cannot extend config from `layers/shared/`": o aviso sumiu com o `nuxt.config.ts` de cada layer (T-0004).
- Função de domínio e teste em arquivos separados: decisão registrada.
- `tokens-fonts-web.css` teve o `url(../fonts/...)` reescrito para `url(/fonts/...)`: decisão registrada.
- `app/assets/css/` fora do Prettier: decisão registrada no `.prettierignore`.
- `catalogo.css`, `comparar.css`, `home.css` e `institucional.css` copiados, ainda sem página que os use: as páginas dos módulos 03, 08, 09, 11 e 12 importam essas folhas.
- ESLint sem o módulo `@nuxt/eslint`: nenhum falso positivo de auto-import apareceu até o módulo 12.
- `vue/multi-word-component-names` desligada: decisão registrada.
- Prettier não cobre `docs/`, `specs/`, `prompts/` nem os `.md` da raiz: decisão registrada no `.prettierignore`.
- `nuxt typecheck` em vez de `tsc --noEmit` direto: decisão registrada.
- Política de instalação do pnpm 12: regra registrada; vale para quem instalar dependência.

### 01-shared-kernel

- `formatar()` com espaço inseparável: decisão registrada.
- O [specs/README.md](../README.md) cita `roadmap.md`, que ainda não existe na pasta `specs/`: `specs/roadmap.md` existe.
- Ambiente "nuxt" do Vitest aqui é client-only: orientação registrada; os testes seguiram o padrão de função pura.

### 02-conteudo-navegacao

- Modelo de `Navegacao` no domínio: `docs/domain/conteudo.md` já segue o contrato (conferido em 01/12).
- Âncoras da Home: os ids existem na Home do módulo 09.
- Numeração dos plugins: convenção registrada nas Decisões; sem conflito de ordem.

### 03-catalogo-listagem

- Faixas de preço da faceta: hoje fixas (até R$ 450, R$ 450 a R$ 550, acima de R$ 550). O backend decide as…: as faixas vêm da faceta `preco` da API; o frontend não as fixa.

### 04-catalogo-produto

- Migalhas sem link: limitação do mock; o contrato já prevê `href` em cada nível.
- Ficha técnica: a tela mostra o que a API manda.
- Frete com valor: coberto no teste do adaptador da T-0411; o mock não precisa do caso.

### 05-busca-pneu

- Lista de aros da aba "Por aro": decisão registrada; a lista vem da API.

### 06-carrinho

- Estado inicial do protótipo: decisão registrada; a sessão nova começa vazia, como diz o contrato.
- Numeração do plugin: convenção registrada nas Decisões; sem conflito de ordem.

### 07-avaliacoes

- Página × deslocamento: a conversão fica no adaptador (T-0706).
- `context-map.md` desatualizado: conferido em 01/12.
- 404 em avaliações: decisão registrada.
- Faixa nas outras páginas: a faixa está na Home, nas políticas, no Sobre nós e no hub.
- `docs/domain/avaliacoes.md` × spec (resolvida em 01/12): o documento do domínio foi corrigido em 01/12.
- Faixa no SSR: os módulos 09 a 12 mantiveram a faixa só no navegador; nenhum pediu SSR.
- Teste do módulo 06 corrigido de passagem (01/12): registro de uma correção já feita.

### 08-comparar

- Comparação padrão: decisão registrada.
- Combinação de filtros sem pneu no seletor: comportamento coberto no e2e da T-0814.
- Medida sugerida ao seletor: decisão registrada.
- HTML do servidor: limitação aceita e registrada; revisitar se a medição com a API real apontar.
- Aviso do Pinia nos testes: só um aviso nos testes, sem efeito no resultado.

### 09-home

- Departamentos e marcas: `docs/domain/conteudo.md` corrigido: departamentos e marcas vêm da `Navegacao`.
- Ordem dos blocos: o RF-17 do PRD já lista a ordem do protótipo.

### 10-politicas

- Bloco `tabela`: `docs/domain/conteudo.md` corrigido: sem `tabela`, com `video`.
- Bloco de tipo desconhecido: vale o ADR 0004 (falha explícita); mudar só se o backend pedir.
- Arquivos compartilhados do contexto Conteúdo: os testes dos módulos 02 e 09 continuaram passando.
- Falha simulada no SSR: decisão registrada.

### 11-institucional

- Fatos: decisão registrada.
- Falha simulada no SSR (T-1108): decisão registrada.

### 12-lojas

- Ordem dos módulos: a Home precisa do contexto Lojas antes do M9: o roadmap passou a executar T-1201..T-1213 antes do módulo 09.
- `lerProdutoResumo` na API pública do Catálogo: registrado no `context-map.md` na T-1209.
- Rota de demonstração `curitiba-sem-banners`: só existe no mock.
- `BannerLoja.alt`: `docs/domain/lojas.md` já segue o contrato (`imagem.alt`).
- `layers/lojas/index.ts` exporta os dois cartões (`.vue`): aceito; nenhum teste do projeto "unidade" importa valor de `#layers/lojas`.

### 13-seo-a11y-entrega

- Nomes das variáveis `NUXT_PUBLIC_SITE_URL` e `NUXT_PUBLIC_INDEXAVEL`: adotados e documentados no README.
- Teste manual com leitor de tela: roteiro no README; executar antes da publicação.

## Fora daqui: o que fica para o dev decidir

- `scripts/handoff/` (`conferir.sh`, `conferir_specs.py`, `validar_contratos.py`, `requirements.txt`): substituídos por `tests/infra/specs.spec.ts` e pelo teste de contrato em TypeScript; apagar ou manter é decisão do dev (T-1416).
