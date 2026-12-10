# Roadmap

Os marcos, a ordem de execução e o que cada um entrega de visível. Cada módulo tem a sua `spec.md` e
a sua `tasks.md`. O ciclo de cada task está em [README.md](README.md).

<!-- ordem-de-execucao: 00, 01, 02, 03, 05, 06, 04, 07, 08, 12:T-1201..T-1213, 09, 10, 11, 12:T-1214..T-1228, 13, 14, 15, 16, 17, 19, 18, 20, 21 -->

## Números

| Módulo | Requisitos | Critérios de aceite | Tasks |
|---|---|---|---|
| [00-fundacao](00-fundacao/spec.md) | 12 | 7 | [13](00-fundacao/tasks.md) |
| [01-shared-kernel](01-shared-kernel/spec.md) | 21 | 10 | [21](01-shared-kernel/tasks.md) |
| [02-conteudo-navegacao](02-conteudo-navegacao/spec.md) | 18 | 10 | [19](02-conteudo-navegacao/tasks.md) |
| [03-catalogo-listagem](03-catalogo-listagem/spec.md) | 16 | 8 | [18](03-catalogo-listagem/tasks.md) |
| [04-catalogo-produto](04-catalogo-produto/spec.md) | 24 | 13 | [31](04-catalogo-produto/tasks.md) |
| [05-busca-pneu](05-busca-pneu/spec.md) | 13 | 10 | [13](05-busca-pneu/tasks.md) |
| [06-carrinho](06-carrinho/spec.md) | 15 | 9 | [13](06-carrinho/tasks.md) |
| [07-avaliacoes](07-avaliacoes/spec.md) | 10 | 7 | [12](07-avaliacoes/tasks.md) |
| [08-comparar](08-comparar/spec.md) | 17 | 12 | [15](08-comparar/tasks.md) |
| [09-home](09-home/spec.md) | 18 | 10 | [15](09-home/tasks.md) |
| [10-politicas](10-politicas/spec.md) | 13 | 10 | [13](10-politicas/tasks.md) |
| [11-institucional](11-institucional/spec.md) | 13 | 9 | [9](11-institucional/tasks.md) |
| [12-lojas](12-lojas/spec.md) | 28 | 16 | [28](12-lojas/tasks.md) |
| [13-seo-a11y-entrega](13-seo-a11y-entrega/spec.md) | 18 | 14 | [18](13-seo-a11y-entrega/tasks.md) |
| [14-qa](14-qa/spec.md) | 18 | 12 | [19](14-qa/tasks.md) |
| [15-marcas](15-marcas/spec.md) | 5 | 5 | [10](15-marcas/tasks.md) |
| [16-blog](16-blog/spec.md) | 8 | 8 | [26](16-blog/tasks.md) |
| [17-medicao](17-medicao/spec.md) | 5 | 5 | [15](17-medicao/tasks.md) |
| [19-ajustes-cliente-lojas-comparar](19-ajustes-cliente-lojas-comparar/spec.md) | 4 | 3 | [5](19-ajustes-cliente-lojas-comparar/tasks.md) |
| [18-blog-geo](18-blog-geo/spec.md) | 6 | 7 | [8](18-blog-geo/tasks.md) |
| [20-blog-layout](20-blog-layout/spec.md) | 8 | 8 | [11](20-blog-layout/tasks.md) |
| [21-landing-page](21-landing-page/spec.md) | 7 | 5 | [9](21-landing-page/tasks.md) |
| **Total** | **297** | **198** | **341** |

## Ordem de execução

A ordem **não** é a numérica. Três módulos trocam de lugar, por dependência:

| Passo | Módulo (trecho) | Por que aqui | O que passa a existir de visível |
|---|---|---|---|
| 1 | **00 Fundação** | Tudo depende | Projeto que sobe em contêiner, testa, valida contrato e serve o mock; `main` protegida |
| 2 | **01 Shared kernel** | `Result`, `Dinheiro`, HTTP, rotas e componentes-base | Página de prova com acordeão, guias, carrossel, diálogo |
| 3 | **02 Conteúdo e navegação** | Moldura de todas as páginas do e-commerce | Cabeçalho, mega menu, rodapé, newsletter, cookies |
| 4 | **03 Listagem** | Primeira tela de negócio; cria `ProdutoResumo` e o card | `/c/pneus-para-carros` com filtros, ordem e paginação |
| 5 | **05 Busca de pneu** | Antes do produto: as páginas reservam o lugar do filtro | Filtro por medida, aro e veículo; busca do cabeçalho |
| 6 | **06 Carrinho** | Antes do produto: o botão Comprar precisa de `useCarrinho` | Minicart funcionando a partir do card |
| 7 | **04 Produto** | Usa o filtro compacto (05) e o carrinho (06) | `/p/3084` completa, com CEP, 360° e sem estoque |
| 8 | **07 Avaliações** | Completa o produto | Faixa de avaliações e lista "Ver mais" |
| 9 | **08 Comparar** | Usa o produto completo e o carrinho | `/comparar` com seletor e tabela |
| 10 | **12 Lojas, primeiro trecho** (T-1201 a T-1213) | A Home e o Sobre nós mostram as lojas | Domínio, adaptador, mock e cartões de loja |
| 11 | **09 Home** | Junta blocos de quatro contextos | `/` completa |
| 12 | **10 Políticas** | Independente | As 8 páginas de `/ajuda/…` |
| 13 | **11 Sobre nós** | Usa os cartões de loja | `/sobre-nos` |
| 14 | **12 Lojas, segundo trecho** (T-1214 a T-1228) | Hub, layout independente e página de loja | `/lojas` e `/lojas/curitiba` |
| 15 | **13 SEO, acessibilidade e entrega** | Fecha | Auditorias, prova da troca de backend, imagem de produção publicada, documentação final |
| 16 | **14 Ajustes de QA** | Depois da validação visual | Mapas, categorias, card, Sobre nós e 404 como o cliente pediu; área logada, `/cart` e `/contato` |
| 17 | **15 Marcas e menu** | Pedido de 04/12 | Página para cada marca, links no menu e na Home, 301 das URLs antigas |
| 18 | **16 Blog** | Pedido de 04/12 | `/blog` com categorias, artigos, autores, avaliações, dados estruturados e 301 do blog atual |
| 19 | **17 Medição** | Pedido de 04/12 | Aceitar ou recusar, Google Tag Manager e os eventos de comércio |
| 20 | **19 Ajustes do cliente** | E-mail de 01/12 | "Solicite orçamento" no topo da loja no celular; Largura, Altura e Aro e só pneus com estoque no Comparar |
| 21 | **18 Blog, pedidos de GEO** | Solicitações da liveSEO de 08/12 | Resumo do texto, sumário depois dele, avaliações com bloqueio de links e antispam, texto na home do blog |
| 22 | **20 Blog, layout novo** | Referências do cliente de 09/12 | Abertura, barra lateral, mosaico e blocos por categoria; artigos reais do blog atual; busca no blog |
| 23 | **21 Landing page em blocos** | Pedido de 10/12 | `/lp/modelo`: LP montada pela API com blocos dos componentes que já existem (proposta P5) |

O comentário `ordem-de-execucao` no alto deste arquivo é lido pelo verificador das specs: ele reprova
qualquer task que dependa de outra que venha depois nesta ordem. Dentro de um módulo, a ordem é a do
arquivo `tasks.md`, não a do número: a T-0012 vem depois da T-0002, e a T-1317 e a T-1318, antes da T-1315.

## O CI cresce com o projeto

A `main` exige dois checks: `CI ok`, que agrega todos os jobs do `ci.yml`, e `Título do PR`. Cada
verificação entra no CI na task que a cria:

| Quando | O que entra | Onde |
|---|---|---|
| T-0000 | Specs e contrato (verificadores), actionlint, imagem de desenvolvimento, título do PR, ruleset | `ci.yml`, `pr.yml` |
| T-0012 | Qualidade (formatação, lint, tipos), Testes, E2E na imagem do projeto, Build; o próprio CI passa a ser testado | `ci.yml`, `tests/infra/ci.spec.ts` |
| T-0003 | Cobertura com limite de 90% em domínio e aplicação, relatório como artefato | job Testes |
| T-0004 | Regras de arquitetura | jobs Qualidade e Testes |
| T-0006 | Lint de marca | job Qualidade |
| T-0008 | Fixtures do mock iguais aos exemplos da API | job Qualidade |
| T-0009 | Contrato em TypeScript, no lugar do verificador em Python | job Testes |
| T-0010 | E2E em 1440 px e 390 px, com relatório e traces na falha | job E2E |
| T-0011 | Segredos, auditoria e revisão de dependências, CodeQL | job Segurança, `codeql.yml` |
| T-0121 | Teste de mutação, semanal e sob demanda | `mutacao.yml` |
| Módulos 02 a 12 | Sem job novo: os testes de cada task entram nos jobs que já existem | — |
| T-1309 | Lighthouse em modo aviso | job Lighthouse |
| T-1310 | Regressão visual contra o protótipo | job Visual |
| T-1312 | A suíte e2e de novo, com a API em outra porta | job E2E backend externo |
| T-1313 | Cobertura de 90% por contexto | job Testes |
| T-1317 | Imagem de produção com teste de fumaça | job Imagem |
| T-1318 | Publicação da imagem aprovada | `cd.yml` |
| T-1316 | Specs conferidas em TypeScript; sai o verificador em Python | job Testes |

## Marcos

| Marco | Passos | Entrega que dá para mostrar ao cliente |
|---|---|---|
| **M0** | 1 | Esqueleto técnico: ambiente em contêiner, CI verde, `main` protegida, mock no ar |
| **M1** | 2, 3 | Moldura do site navegável (cabeçalho, menus, rodapé) |
| **M2** | 4, 5, 6 | Buscar um pneu, filtrar a listagem e pôr no carrinho |
| **M3** | 7, 8, 9 | Página de produto completa, avaliações e comparador |
| **M4** | 10 a 13 | Home, políticas e Sobre nós |
| **M5** | 14 | Lojas físicas independentes |
| **M6** | 15, 16 | Entrega: auditorias, backend trocável, documentação |
| **M7** | 17 | Marcas no menu e na Home |
| **M8** | 18 | Blog dentro da aplicação |
| **M9** | 19 | Medição com consentimento |
| **M10** | 21 | Blog com os pedidos de GEO da liveSEO |
| **M11** | 23 | Modelo de landing page em blocos |

## Dependências entre módulos

```
00 ─► 01 ─► 02 ─► 03 ─┬─► 05 ─┐
                      ├─► 06 ─┼─► 04 ─► 07 ─► 08
                      │       │
                      └───────┴─► 12a ─► 09
                                    │
                         02 ─► 10   ├─► 11
                                    └─► 12b ─► 13 (depois de todos)
```

## Rastreabilidade: PRD → módulo

| RF | O quê | Módulos |
|---|---|---|
| RF-01 | Mega menu de departamentos e aros, REQ-14-08 | 02, T-1438 |
| RF-02 | Busca por medida, aro e veículo, REQ-14-08 | 05 (lugar reservado em 02, 03, 04, 09, 10, 11), T-1438 |
| RF-03 | Listagem, 12 por página | 03 |
| RF-04 | Facetas com contagem | 03 |
| RF-05 | Ordenação e paginação | 03 |
| RF-06 | Página de produto | 04 |
| RF-07 | Prazo e frete por CEP | 04 |
| RF-08 | Produto sem estoque e Avise-me | 04 (card em 03) |
| RF-09 | Carrinho e minicart | 06 |
| RF-10 | Avaliações | 07 |
| RF-11 | Comparar pneus | 08, 19 |
| RF-12 | Políticas | 10 |
| RF-13 | Sobre nós | 11 |
| RF-14 | Hub de lojas | 12 |
| RF-15 | Página de loja independente | 12, 19 |
| RF-16 | Newsletter | 02 |
| RF-17 | Home e landing pages em blocos | 09, 21 |
| RF-18 | Aviso de cookies | 02 |
| RF-19 | Entrar, criar conta, recuperar a senha e sair | 14 |
| RF-20 | Pedidos, dados e endereços na conta | 14 |
| RF-21 | Página do carrinho | 14 |
| RF-22 | Página de contato | 14 |
| RF-23 | Página de cada marca | 15 |
| RF-24 | Ler o blog | 16, 18 |
| RF-25 | Autores do blog | 16 |
| RF-26 | Avaliar um artigo | 16, 18 |
| RF-27 | Blog achado no buscador | 16, 18 |
| RF-28 | Consentimento de medição | 17 |
| RF-29 | Medição pelo GTM | 17 |

Os requisitos não funcionais (RNF-01 a RNF-08) são cobrados em cada módulo e auditados em conjunto
no módulo 13. A lista por requisito (`REQ-NN-xx` → task) está na `spec.md` e na `tasks.md` de cada módulo.

## Rastreabilidade RF → requisito → task

Cada RF e RNF do [PRD](../docs/prd.md), os requisitos que o citam na tabela de requisitos das specs e as
tasks que citam esses requisitos no campo **Requisito**. Gerada a partir das specs no fechamento da
T-1316; `tests/infra/specs.spec.ts` confere que todo RF e RNF aparece em ao menos uma spec e que todo
requisito tem task.

| PRD | Requisitos | Tasks |
|---|---|---|
| RF-01 | REQ-02-01, REQ-02-02, REQ-02-03, REQ-02-05, REQ-02-06, REQ-02-08, REQ-02-09, REQ-02-10, REQ-09-07, REQ-12-27, REQ-14-04, REQ-14-08, REQ-15-03, REQ-15-04, REQ-16-08 | T-0201, T-0202, T-0203, T-0204, T-0205, T-0206, T-0207, T-0208, T-0209, T-0210, T-0219, T-0910, T-1215, T-1434, T-1438, T-1505, T-1508, T-1509, T-1624, T-1626 |
| RF-02 | REQ-02-04, REQ-04-01, REQ-05-01, REQ-05-02, REQ-05-03, REQ-05-04, REQ-05-05, REQ-05-06, REQ-05-07, REQ-05-08, REQ-05-09, REQ-05-10, REQ-05-11, REQ-06-11, REQ-09-03, REQ-10-09, REQ-11-09, REQ-14-04, REQ-14-06, REQ-14-08 | T-0206, T-0403, T-0425, T-0431, T-0501, T-0502, T-0503, T-0504, T-0507, T-0508, T-0509, T-0510, T-0511, T-0512, T-0513, T-0610, T-0611, T-0913, T-0915, T-1012, T-1108, T-1434, T-1436, T-1438 |
| RF-03 | REQ-01-16, REQ-03-01, REQ-03-02, REQ-03-03, REQ-03-13, REQ-14-02, REQ-14-03, REQ-14-04 | T-0115, T-0120, T-0301, T-0302, T-0303, T-0306, T-0307, T-0308, T-0310, T-0313, T-0316, T-1432, T-1433, T-1434 |
| RF-04 | REQ-03-05, REQ-03-06, REQ-03-07, REQ-03-08, REQ-03-11 | T-0304, T-0305, T-0306, T-0309, T-0311, T-0312, T-0314, T-0315, T-0317 |
| RF-05 | REQ-01-15, REQ-03-09, REQ-03-10 | T-0114, T-0120, T-0304, T-0311, T-0315, T-0316 |
| RF-06 | REQ-04-01, REQ-04-02, REQ-04-03, REQ-04-04, REQ-04-05, REQ-04-06, REQ-04-10, REQ-04-11, REQ-04-12, REQ-04-13, REQ-04-14, REQ-04-15, REQ-04-16, REQ-04-17, REQ-04-19 | T-0401, T-0402, T-0403, T-0404, T-0409, T-0410, T-0413, T-0416, T-0417, T-0418, T-0419, T-0420, T-0424, T-0425, T-0426, T-0427, T-0431 |
| RF-07 | REQ-04-09, REQ-14-14 | T-0405, T-0406, T-0407, T-0411, T-0414, T-0416, T-0422, T-0425, T-1443, T-1444 |
| RF-08 | REQ-03-04, REQ-04-20, REQ-04-21, REQ-06-02, REQ-08-12 | T-0303, T-0308, T-0313, T-0401, T-0408, T-0409, T-0412, T-0415, T-0416, T-0423, T-0429, T-0431, T-0601, T-0602, T-0802, T-0812, T-0814 |
| RF-09 | REQ-01-13, REQ-02-04, REQ-04-07, REQ-04-08, REQ-04-18, REQ-06-01, REQ-06-02, REQ-06-03, REQ-06-04, REQ-06-08, REQ-06-09, REQ-06-10, REQ-06-11, REQ-06-12, REQ-08-12, REQ-14-13, REQ-21-07 | T-0112, T-0120, T-0206, T-0421, T-0425, T-0428, T-0431, T-0601, T-0602, T-0603, T-0604, T-0608, T-0609, T-0610, T-0611, T-0612, T-0613, T-0802, T-0812, T-0814, T-1444, T-2107, T-2109 |
| RF-10 | REQ-04-22, REQ-07-01, REQ-07-02, REQ-07-03, REQ-07-04, REQ-07-05, REQ-07-06, REQ-07-08, REQ-09-10, REQ-10-09, REQ-11-09, REQ-12-06, REQ-14-04 | T-0419, T-0426, T-0701, T-0702, T-0703, T-0704, T-0705, T-0707, T-0708, T-0709, T-0710, T-0711, T-0712, T-0913, T-1012, T-1108, T-1214, T-1434 |
| RF-11 | REQ-04-08, REQ-08-01, REQ-08-02, REQ-08-03, REQ-08-04, REQ-08-05, REQ-08-06, REQ-08-07, REQ-08-08, REQ-08-09, REQ-08-10, REQ-08-11, REQ-08-12, REQ-08-13, REQ-08-14, REQ-08-15 | T-0425, T-0428, T-0801, T-0802, T-0803, T-0804, T-0805, T-0806, T-0808, T-0810, T-0811, T-0812, T-0813, T-0814, T-0815 |
| RF-12 | REQ-10-01, REQ-10-02, REQ-10-03, REQ-10-04, REQ-10-05, REQ-10-06, REQ-10-07, REQ-10-08 | T-1001, T-1002, T-1003, T-1005, T-1009, T-1010, T-1011, T-1012, T-1013 |
| RF-13 | REQ-01-18, REQ-11-01, REQ-11-02, REQ-11-03, REQ-11-04, REQ-11-05, REQ-11-06, REQ-11-07, REQ-11-08, REQ-11-10, REQ-12-26, REQ-14-05 | T-0117, T-0120, T-1101, T-1106, T-1107, T-1108, T-1109, T-1215, T-1435 |
| RF-14 | REQ-02-07, REQ-09-06, REQ-11-05, REQ-11-06, REQ-12-01, REQ-12-02, REQ-12-03, REQ-12-04, REQ-12-05, REQ-12-06, REQ-12-26, REQ-12-27, REQ-12-28, REQ-14-01 | T-0208, T-0911, T-0915, T-1107, T-1108, T-1204, T-1205, T-1213, T-1214, T-1215, T-1431 |
| RF-15 | REQ-01-11, REQ-01-18, REQ-06-15, REQ-12-08, REQ-12-09, REQ-12-10, REQ-12-11, REQ-12-12, REQ-12-13, REQ-12-14, REQ-12-15, REQ-12-16, REQ-12-17, REQ-12-18, REQ-12-19, REQ-12-20, REQ-12-21, REQ-14-01 | T-0110, T-0117, T-0120, T-0611, T-1201, T-1202, T-1203, T-1209, T-1216, T-1217, T-1218, T-1219, T-1220, T-1221, T-1222, T-1223, T-1224, T-1225, T-1226, T-1227, T-1228, T-1431 |
| RF-16 | REQ-02-12, REQ-02-13 | T-0214, T-0215, T-0216, T-0217, T-0218, T-0219 |
| RF-17 | REQ-01-10, REQ-01-12, REQ-01-16, REQ-09-01, REQ-09-02, REQ-09-03, REQ-09-04, REQ-09-05, REQ-09-06, REQ-09-07, REQ-09-08, REQ-09-09, REQ-09-10, REQ-09-11, REQ-09-12, REQ-09-13, REQ-09-14, REQ-09-15, REQ-12-28, REQ-15-03, REQ-16-08, REQ-21-01, REQ-21-02, REQ-21-04, REQ-21-05, REQ-21-07 | T-0109, T-0111, T-0115, T-0120, T-0901, T-0902, T-0903, T-0904, T-0907, T-0908, T-0909, T-0910, T-0911, T-0912, T-0913, T-0915, T-1213, T-1507, T-1624, T-1626, T-2101, T-2102, T-2103, T-2105, T-2106, T-2107, T-2109 |
| RF-18 | REQ-02-14, REQ-17-01 | T-0212, T-0219, T-1702, T-1707, T-1715 |
| RF-19 | REQ-14-09 | T-1439 |
| RF-20 | REQ-14-10, REQ-14-11, REQ-14-12 | T-1440, T-1441, T-1442 |
| RF-21 | REQ-14-13, REQ-14-14, REQ-14-15 | T-1443, T-1444, T-1445 |
| RF-22 | REQ-14-16, REQ-14-17, REQ-14-18 | T-1446, T-1447, T-1448, T-1449 |
| RF-23 | REQ-15-01, REQ-15-02, REQ-15-03, REQ-15-05 | T-1501, T-1502, T-1504, T-1505, T-1506, T-1507, T-1508, T-1510 |
| RF-24 | REQ-16-01, REQ-16-02, REQ-16-03, REQ-16-08, REQ-18-01, REQ-18-02, REQ-18-03, REQ-18-04 | T-1601, T-1602, T-1603, T-1604, T-1606, T-1609, T-1610, T-1611, T-1612, T-1613, T-1614, T-1615, T-1616, T-1619, T-1620, T-1621, T-1624, T-1626, T-1801, T-1803, T-1806, T-1807, T-1808 |
| RF-25 | REQ-16-04 | T-1615, T-1622 |
| RF-26 | REQ-16-05, REQ-18-05, REQ-18-06 | T-1605, T-1607, T-1609, T-1610, T-1612, T-1617, T-1618, T-1621, T-1626, T-1802, T-1804, T-1805, T-1808 |
| RF-27 | REQ-16-06, REQ-16-07, REQ-18-04 | T-1608, T-1619, T-1620, T-1621, T-1622, T-1623, T-1625, T-1626, T-1807, T-1808 |
| RF-28 | REQ-17-01, REQ-17-02 | T-1702, T-1705, T-1706, T-1707, T-1715 |
| RF-29 | REQ-17-03, REQ-17-04, REQ-17-05 | T-1701, T-1703, T-1704, T-1705, T-1708, T-1709, T-1710, T-1711, T-1712, T-1713, T-1714, T-1715 |
| RNF-01 | REQ-00-09, REQ-01-07, REQ-01-16, REQ-01-17, REQ-02-02, REQ-02-10, REQ-02-11, REQ-03-07, REQ-03-15, REQ-04-23, REQ-05-09, REQ-08-16, REQ-08-17, REQ-09-13, REQ-09-17, REQ-10-06, REQ-10-12, REQ-11-11, REQ-12-07, REQ-12-22, REQ-13-01, REQ-13-02, REQ-13-03, REQ-13-04, REQ-14-18, REQ-14-19, REQ-15-01, REQ-15-05, REQ-16-01, REQ-16-02, REQ-16-03, REQ-16-04, REQ-16-06, REQ-16-07, REQ-18-01, REQ-18-02, REQ-18-03, REQ-18-04, REQ-18-06, REQ-21-03, REQ-21-06 | T-0010, T-0106, T-0115, T-0116, T-0120, T-0205, T-0210, T-0219, T-0309, T-0312, T-0315, T-0318, T-0430, T-0508, T-0512, T-0805, T-0807, T-0809, T-0810, T-0814, T-0901, T-0903, T-0905, T-0913, T-0914, T-1001, T-1004, T-1009, T-1012, T-1013, T-1103, T-1108, T-1109, T-1206, T-1207, T-1214, T-1226, T-1302, T-1303, T-1304, T-1305, T-1449, T-1450, T-1502, T-1503, T-1504, T-1601, T-1602, T-1603, T-1604, T-1606, T-1608, T-1609, T-1610, T-1611, T-1612, T-1613, T-1614, T-1615, T-1616, T-1619, T-1620, T-1621, T-1622, T-1623, T-1625, T-1626, T-1801, T-1803, T-1804, T-1806, T-1807, T-1808, T-2101, T-2104, T-2105, T-2108, T-2109 |
| RNF-02 | REQ-00-09, REQ-01-10, REQ-01-11, REQ-01-12, REQ-01-13, REQ-01-20, REQ-02-02, REQ-02-06, REQ-02-09, REQ-02-15, REQ-04-18, REQ-05-01, REQ-05-03, REQ-06-10, REQ-09-02, REQ-10-03, REQ-11-08, REQ-12-16, REQ-13-05, REQ-13-06, REQ-14-12, REQ-14-15, REQ-14-17, REQ-16-03, REQ-18-03, REQ-21-03 | T-0010, T-0109, T-0110, T-0111, T-0112, T-0119, T-0120, T-0205, T-0207, T-0208, T-0209, T-0211, T-0219, T-0428, T-0431, T-0508, T-0513, T-0609, T-0613, T-0907, T-0915, T-1010, T-1012, T-1013, T-1109, T-1202, T-1223, T-1228, T-1306, T-1307, T-1442, T-1445, T-1448, T-1603, T-1604, T-1615, T-1616, T-1621, T-1803, T-1806, T-1808, T-2101, T-2105, T-2108, T-2109 |
| RNF-03 | REQ-01-18, REQ-07-10, REQ-09-18, REQ-11-04, REQ-12-04, REQ-12-17, REQ-13-07, REQ-13-08, REQ-14-01 | T-0117, T-0120, T-0710, T-0711, T-0907, T-0913, T-0915, T-1106, T-1109, T-1214, T-1224, T-1308, T-1309, T-1431 |
| RNF-04 | REQ-00-05, REQ-01-20, REQ-12-12, REQ-13-09, REQ-13-14 | T-0006, T-0119, T-0120, T-1219, T-1226, T-1310, T-1314 |
| RNF-05 | REQ-01-04, REQ-01-19, REQ-02-01, REQ-05-13, REQ-06-05, REQ-10-13, REQ-11-13, REQ-12-25, REQ-13-11, REQ-13-12, REQ-14-07 | T-0103, T-0118, T-0201, T-0202, T-0203, T-0204, T-0503, T-0505, T-0506, T-0507, T-0602, T-0604, T-0605, T-1005, T-1006, T-1007, T-1104, T-1105, T-1208, T-1209, T-1210, T-1211, T-1311, T-1312, T-1437 |
| RNF-06 | REQ-01-03, REQ-01-05, REQ-01-14, REQ-02-13, REQ-02-16, REQ-02-17, REQ-03-12, REQ-03-16, REQ-04-17, REQ-04-24, REQ-05-12, REQ-06-07, REQ-06-13, REQ-07-07, REQ-07-10, REQ-08-14, REQ-08-17, REQ-09-16, REQ-10-10, REQ-10-11, REQ-11-12, REQ-12-23, REQ-13-10, REQ-14-06, REQ-14-10, REQ-14-13, REQ-15-02, REQ-16-01, REQ-16-02, REQ-16-05, REQ-18-06, REQ-21-05 | T-0103, T-0104, T-0113, T-0120, T-0205, T-0213, T-0215, T-0216, T-0217, T-0218, T-0307, T-0310, T-0315, T-0316, T-0403, T-0404, T-0410, T-0413, T-0416, T-0425, T-0427, T-0506, T-0507, T-0508, T-0509, T-0510, T-0513, T-0607, T-0610, T-0613, T-0703, T-0706, T-0710, T-0711, T-0712, T-0805, T-0807, T-0809, T-0810, T-0814, T-0905, T-0906, T-0913, T-1003, T-1006, T-1007, T-1008, T-1012, T-1102, T-1108, T-1205, T-1210, T-1211, T-1226, T-1228, T-1301, T-1436, T-1440, T-1444, T-1506, T-1601, T-1602, T-1605, T-1606, T-1607, T-1609, T-1610, T-1611, T-1612, T-1613, T-1614, T-1615, T-1617, T-1618, T-1619, T-1620, T-1621, T-1626, T-1804, T-1808, T-2103, T-2105, T-2109 |
| RNF-07 | REQ-01-01, REQ-01-02, REQ-01-08, REQ-01-09, REQ-01-21, REQ-12-24, REQ-13-13 | T-0101, T-0102, T-0107, T-0108, T-0121, T-1212, T-1227, T-1313 |
| RNF-08 | REQ-02-12, REQ-04-09, REQ-04-21, REQ-06-14, REQ-08-02, REQ-13-14, REQ-14-09, REQ-14-14, REQ-14-17, REQ-16-05, REQ-17-01, REQ-17-02, REQ-17-04, REQ-18-05 | T-0214, T-0215, T-0216, T-0217, T-0218, T-0219, T-0405, T-0406, T-0407, T-0408, T-0411, T-0412, T-0414, T-0415, T-0416, T-0422, T-0423, T-0425, T-0429, T-0607, T-0611, T-0613, T-0801, T-0808, T-0810, T-0814, T-1314, T-1439, T-1443, T-1444, T-1448, T-1605, T-1607, T-1609, T-1610, T-1612, T-1617, T-1618, T-1621, T-1626, T-1702, T-1704, T-1705, T-1706, T-1707, T-1708, T-1712, T-1713, T-1715, T-1802, T-1804, T-1805, T-1808 |

## Dúvidas do cliente que travam tasks

Do [PRD](../docs/prd.md), seção 10. Sem resposta, a task segue com a premissa registrada na spec.

| Dúvida | Trava ou muda | Premissa adotada |
|---|---|---|
| D1 Autenticação e sessão da API | 06 (carrinho), 13 (troca de backend) | Leitura pública; carrinho por cookie de sessão |
| D2 Forma final das URLs | 01 (rotas), 05 (destino da busca) | Rotas propostas (`/c/…`, `/p/…`, `/lojas/…`) |
| D3 Regra de frete grátis | 03 e 04 (selo) | Vem pronta por produto |
| D4 Avaliações: API ou widget | 07 | API da TireShop |
| D5 Comparar: linhas, INMETRO, "Qual escolher" | 08 | As linhas do protótipo; INMETRO como imagem |
| D6 Vitrine da loja física | 12 | Preço de loja vem pronto da API |
| D7 UTV no menu | 02 | Aro 15, como no site |

As dúvidas D8 a D14 nasceram da triagem das Pendências (T-1316) e não travam task: a lista, com as
pendências de cada uma, está em [docs/pendencias.md](../docs/pendencias.md#dúvidas-do-cliente).

## Como conferir as specs

Desde a T-1316, as specs são conferidas por `tests/infra/specs.spec.ts`, no job Testes do CI:

```
bin/pnpm exec vitest run --project unidade tests/infra/specs.spec.ts
```

O verificador em Python original (`scripts/handoff/conferir_specs.py`) saiu do CI, junto com o
job Specs e o alvo `handoff` do `Dockerfile` e do `compose.yaml`. Os arquivos ficam no repositório até o
dev decidir o destino deles (T-1416 do [backlog pós-entrega](../docs/pendencias.md#backlog-pós-entrega)).
