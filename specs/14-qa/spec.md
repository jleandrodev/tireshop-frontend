# Spec 14 — Ajustes de QA

| | |
|---|---|
| Marco | M6 |
| Contexto do domínio | [Catálogo](../../docs/domain/catalogo.md), [Conteúdo](../../docs/domain/conteudo.md), [Lojas físicas](../../docs/domain/lojas.md), [Conta](../../docs/domain/conta.md), [Carrinho](../../docs/domain/carrinho.md), [Entrega](../../docs/domain/entrega.md), [Relacionamento](../../docs/domain/relacionamento.md) e o [shared kernel](../../docs/domain/shared-kernel.md) |
| Telas do protótipo | `categoria-*.html`, `home.html`, `loja-*.html`, `lojas.html`, `sobre-nos.html`. Carrinho, contato e conta não têm protótipo: arquitetura (P07, P10 a P14, P25) e wireframes |
| ADRs que se aplicam | 0002, 0006, 0007, 0010, 0012, 0015 |
| Depende de | Módulos 00 a 13 |

## 1. Objetivo

Corrigir o que a validação visual de 02/12/2026 apontou, com o protótipo como referência: o site
passa a mostrar os mapas, a primeira dobra das categorias, o card de produto, a apresentação do
Sobre nós e a página de não encontrado como o cliente espera. Na segunda onda, passam a existir a
área logada, a página do carrinho e a de contato.

## 2. Requisitos

| Id | Requisito | RF do PRD |
|---|---|---|
| REQ-14-01 | O mapa da página de loja e do hub aparece direto, num `iframe` com `loading="lazy"` e `title`; o vídeo continua com capa clicável. | RF-14, RF-15, RNF-03, ADR 0012 |
| REQ-14-02 | A primeira dobra da categoria tem o ícone do departamento no H1, a arte da categoria à esquerda do filtro e ícones nas abas dele; "página X de Y" só com mais de uma página; o FAQ da categoria, com o botão do WhatsApp, fecha a página. | RF-03 |
| REQ-14-03 | O card de produto segue o protótipo: botão em largura total, selo de frete grátis na mídia, nota em número, linha do desconto à vista, parcela em negrito e "Preço anterior:". | RF-03 |
| REQ-14-04 | O texto de apoio da categoria é uma seção cinza separada da vitrine; a barra de topo fica fora do cabeçalho fixo; cabeçalho, menus, painel de filtros, filtro compacto e rodapé trazem os elementos do protótipo (selos de confiança com a nota da loja). | RF-01, RF-02, RF-03, RF-10 |
| REQ-14-05 | O Sobre nós abre com um banner, seguido dos cartões de fatos e da apresentação em fundo claro, com a capa do vídeo `lazy` e um só H1. | RF-13 |
| REQ-14-06 | A página de não encontrado mostra um "404" grande e decorativo, o H1, o botão para a Home, o filtro de pneus e o blog (que some se `GET /home` falhar); os ícones aparecem nas páginas de erro. | RF-02, RNF-06, ADR 0010 |
| REQ-14-07 | Com o mock interno e `apiBase` relativa, o servidor chama o mock por dentro do Nitro: a página renderiza mesmo quando o endereço pedido não é alcançável de dentro do contêiner. | RNF-05, ADR 0003 |
| REQ-14-08 | Os departamentos UTV e OTR têm ícones próprios, preenchidos como os demais: UTV é um side-by-side com gaiola, dois bancos e pneus grandes; OTR é uma máquina sobre pneus, nunca esteira. | RF-01, RF-02 |
| REQ-14-09 | O cliente entra, cria conta, recupera a senha e sai; o cabeçalho, a barra de topo, o menu do celular e o rodapé levam à conta. A sessão é um cookie `HttpOnly` da API; sem sessão, a conta redireciona ao login e volta ao destino. A tela de login não mostra credencial nenhuma; o acesso de demonstração (só no mock) vai nas instruções a quem valida. | RF-19, RNF-08, ADR 0015 |
| REQ-14-10 | A visão geral mostra o último pedido e atalhos; "Meus pedidos" lista todos, com filtro por situação na URL. | RF-20, RNF-06 |
| REQ-14-11 | O detalhe do pedido mostra o caminho por etapas, o rastreio, os documentos, os pneus, a entrega e os valores como vieram da API; pedido que não existe é 404. | RF-20 |
| REQ-14-12 | O cliente altera dados e senha e inclui, altera e remove endereços, com erros ligados a cada campo. | RF-20, RNF-02 |
| REQ-14-13 | `/cart` mostra os pneus do carrinho, com quantidade de 1 a 8 e "Remover", e os estados carregando, vazio (com a busca de pneus) e erro; fica fora do índice. | RF-21, RF-09, RNF-06 |
| REQ-14-14 | Um CEP simula o frete de todos os itens numa chamada; mudar os itens descarta o resultado; o CEP não é guardado. | RF-21, RF-07, RNF-08 |
| REQ-14-15 | O resumo mostra o total à vista e em até 12x como vieram da API; "Finalizar compra" leva à URL configurada e, sem ela, avisa e oferece o WhatsApp; no celular, total e botão ficam fixos no pé. | RF-21, RNF-02 |
| REQ-14-16 | A mensagem de contato é validada no domínio e enviada por `POST /contato` (proposta), com assunto de uma lista fechada e número do pedido opcional. | RF-22 |
| REQ-14-17 | O formulário de contato liga cada erro ao campo, mantém o texto quando o envio falha, mostra a confirmação da API e não guarda nada no navegador. | RF-22, RNF-02, RNF-08 |
| REQ-14-18 | `/contato` é indexável e traz WhatsApp com horário, telefone, e-mail, formulário, lojas e perguntas frequentes; "Contato" e "Fale conosco" passam a ser links internos. | RF-22, RNF-01 |
| REQ-14-19 | Toda página, inclusive a de erro, declara o favicon (o pneu do logotipo) em SVG e ICO, o ícone de toque e o manifesto, e os arquivos existem. | RNF-01 |

## 3. Critérios de aceite

**CA-14-01 · Mapa visível**
- **Dado** `/lojas/curitiba` ou `/lojas`
- **Quando** a página abre
- **Então** há um `iframe` do Google Maps com `loading="lazy"` e nenhum botão "Ver o mapa"

**CA-14-02 · Primeira dobra da categoria**
- **Dado** `/c/pneus-para-carros` em 1440 px
- **Quando** a página abre
- **Então** vejo o ícone ao lado do H1, "26 pneus · página 1 de 3", a arte à esquerda do filtro e, depois da vitrine, o texto de apoio em fundo cinza e 7 perguntas frequentes

**CA-14-03 · Card**
- **Dado** um card em estoque com frete grátis
- **Quando** ele é mostrado
- **Então** o selo está sob a foto, a nota aparece em número e "Comprar" ocupa a largura do card

**CA-14-04 · Cabeçalho fixo sem a barra de topo**
- **Dado** a listagem rolada
- **Quando** olho a lateral de filtros
- **Então** ela fica abaixo do cabeçalho fixo, sem passar por baixo dele

**CA-14-05 · Sobre nós**
- **Dado** `/sobre-nos`
- **Quando** a página abre
- **Então** a ordem é banner, fatos, apresentação clara com o H1, e o restante

**CA-14-06 · Não encontrado**
- **Dado** `/isto-nao-existe`
- **Quando** escolho uma medida no filtro e busco
- **Então** chego à listagem da medida, sem a página de erro

**CA-14-07 · Porta publicada diferente**
- **Dado** a imagem de produção no modo demonstração
- **Quando** peço `/` com um `Host` que o contêiner não alcança
- **Então** a resposta é 200

**CA-14-08 · Ícones de UTV e OTR**
- **Dado** a grade de departamentos, o mega menu ou o menu do celular
- **Quando** vejo UTV e OTR
- **Então** UTV é um utilitário lado a lado, distinto da moto, e OTR é uma pá-carregadeira sobre pneus

**CA-14-09 · Entrar na demonstração**
- **Dado** o ambiente de demonstração
- **Quando** abro `/entrar` e entro com o acesso recebido nas instruções
- **Então** vejo a visão geral, e o cabeçalho diz "Olá, Marina"

**CA-14-10 · Conta protegida**
- **Dado** que não entrei
- **Quando** abro `/minha-conta/pedidos`
- **Então** o servidor me leva ao login e, depois de entrar, volto aos pedidos

**CA-14-11 · Carrinho**
- **Dado** dois modelos no carrinho
- **Quando** abro `/cart` e calculo o CEP 80010000
- **Então** há uma única chamada com os dois itens, e o resumo mostra o prazo

**CA-14-12 · Contato**
- **Dado** `/contato`
- **Quando** envio o formulário preenchido
- **Então** vejo a confirmação da API

## 4. Contratos

| Endpoint | Schema | Usado para |
|---|---|---|
| `GET /categorias/{slug}` | `Categoria` (`arte` passa a ser mapeada; o contrato não muda) | Primeira dobra e FAQ da categoria |
| `GET /home` | `PaginaInicial` | Blog da página de não encontrado |
| `GET /avaliacoes/resumo` | `ResumoAvaliacoes` | Nota no selo do rodapé |
| `GET`, `POST`, `DELETE /conta/sessao`; `POST /conta/cadastro`; `POST /conta/recuperar-senha` (**proposta**) | `Sessao`, `Confirmacao` | Entrar, criar conta, recuperar, sair |
| `GET`, `PUT /conta/perfil`; `PUT /conta/senha`; `/conta/pedidos`; `/conta/enderecos` (**proposta**) | `Perfil`, `PedidoResumo`, `Pedido`, `Endereco` | Área logada |
| `GET /carrinho` e itens; `POST /frete/simulacoes` | `Carrinho`, `SimulacaoDeFrete` (contratos sem mudança) | Página do carrinho |
| `POST /contato` (**proposta**) | `MensagemDeContato`, `Confirmacao` | Formulário de contato |

## 5. Estados de tela

| Bloco | Carregando | Sucesso | Vazio | Erro |
|---|---|---|---|---|
| Mapa | Área reservada | `iframe` | — | Fica o link "Abrir no Google Maps" |
| FAQ da categoria | No servidor, não há | Acordeão | Some | Some |
| Blog da 404 | — | 3 artigos | Some | Some |
| Nota do selo do rodapé | Sem número | "X de 5 na Trustvox" | Sem número | Sem número |
| Pedidos, perfil, endereços | Esqueleto | Dados | Texto com saída | "Tentar de novo"; 401 volta ao login |
| Itens do carrinho | Esqueleto | Lista e resumo | "Seu carrinho está vazio", busca e WhatsApp | "Tentar de novo" |
| Frete do carrinho | "Calculando…" | Prazo e frete | — | Mensagem e "Tentar de novo" |
| Formulário de contato | "Enviando" no botão | Confirmação | — | Aviso, com o texto mantido |
| Lojas e perguntas do contato | No servidor, não há | Cartões e acordeão | Somem | Somem |

## 6. Regras de marca, acessibilidade e SEO do módulo

- O "404" grande é decorativo (`aria-hidden`); o H1 continua "Página não encontrada".
- Verde de ação só em seguir, comprar e confirmar (ADR 0006).
- A 404 e a 500 continuam `noindex` e sem canônica; a 500 segue mínima, sem depender da API.
- O banner do Sobre nós é a arte do cliente em WebP (computador inteiro, celular recortado no texto), com `width`, `height` e `alt`.
- Conta e carrinho são `noindex` e ficam fora do sitemap; a conta responde `private, no-store`.
- `/contato` é indexável, com `BreadcrumbList` e `FAQPage`.

## 7. Fora do escopo

- Checkout, pagamento, cancelamento de pedido e exclusão de conta.
- Busca de endereço pelo CEP, filtro de pedidos por período, produtos sugeridos no carrinho e
  reCAPTCHA no contato (docs/pendencias.md).
- Consentimento de cookies por categoria (dúvida D15).
