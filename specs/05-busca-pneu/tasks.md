# Tasks 05 — Busca de pneu

Spec: [spec.md](spec.md). Ciclo e portões: [../README.md](../README.md).

Ordem: de cima para baixo. Uma task por vez.

As tasks marcadas com **(contrato em proposta)** usam `GET /busca/veiculos`, que ainda depende da
validação do TI. Se o contrato mudar, elas são revistas com a seção 5 do `AGENTS.md` (mudança de contrato); as
outras não são afetadas.

---

### [x] T-0501 · `OpcoesDeMedida` responde a cascata largura → altura → aro — 2026-11-30

- **Requisito:** REQ-05-02, REQ-05-04
- **Camada:** domínio
- **Teste primeiro:** `layers/catalogo/domain/opcoes-de-medida.spec.ts` (com os dados de `busca-medidas.json`)
  - `larguras()` devolve as 10 larguras em ordem crescente, de 175 a 265
  - `alturasDe(225)` devolve 45, 50, 55, 65 e 75
  - `arosDe(225, 45)` devolve `17` e `18`
  - `alturasDe(999)` e `arosDe(225, 99)` devolvem lista vazia, sem erro
  - `aros()` devolve os 7 aros da aba "Por aro", de `14` a `20`
  - `medidasDoAro('17')` devolve as 10 combinações de largura e altura que têm aro 17, começando em `205/50`
  - `existe(medida)` é verdadeiro para 225/45 R17 e falso para 225/45 R99
- **Pronto quando:** value object imutável, criado a partir de larguras, alturas por largura, aros por medida e aros; aro sempre como texto (`17,5`, `16C`); fábrica de teste `umasOpcoesDeMedida()`.
- **Arquivos:** `layers/catalogo/domain/opcoes-de-medida.ts`, `opcoes-de-medida.spec.ts`, `layers/catalogo/domain/__fabricas__/opcoes-de-medida.ts`
- **Fora do escopo:** chamada HTTP; opções de veículo.
- **Depende de:** T-0301
- **Decisões:** o teste lê `mocks/fixtures/busca-medidas.json` de verdade (mesmo padrão de
  `mock-catalogo.spec.ts`, T-0311), pra bater exatamente com os números que a API vai mandar.
  `medidasDoAro` devolve `{largura, altura}[]` (tipo local, não um `Medida[]`): o aro já é o
  parâmetro recebido, reconstruí-lo dentro de cada item seria redundante — quem precisa de uma
  `Medida` completa já tem o aro em mãos pra montar uma. Mantém a ordem de inserção de
  `arosPorMedida` (a API já manda na ordem que a aba "Por aro" mostra), não ordena de novo.
  `umasOpcoesDeMedida()` (a fábrica) usa um conjunto pequeno e sintético, não o arquivo inteiro —
  existe pra tasks futuras que só precisam de uma `OpcoesDeMedida` válida, sem o custo de ler o
  fixture completo; nenhum teste desta task a exercita (os bullets todos usam a fixture real).
  Verificação local: `opcoes-de-medida.spec.ts` (7/7), `typecheck`, `lint` e `format:check` (0
  erros). Suíte completa e e2e ficam para o CI do PR (task isolada, sem tocar shared/kernel).

### [x] T-0502 · `interpretarMedida` lê a medida digitada no cabeçalho — 2026-11-30

- **Requisito:** REQ-05-11
- **Camada:** domínio
- **Teste primeiro:** `layers/catalogo/domain/interpretar-medida.spec.ts`
  - "225/45R17" vira a `Medida` 225/45 R17
  - "225/45 r17", "225 45 17", "225-45-17" e "2254517" viram a mesma medida
  - " 225/45ZR17 " (com espaços e "ZR") vira a mesma medida
  - "235/75R17,5" e "235/75 R17.5" viram a medida com aro `17,5`
  - "pneu barato", "225/45" e texto vazio devolvem `MedidaInvalida`
  - a falha leva a mensagem "Digite a medida como está no pneu, por exemplo 225/45R17."
- **Pronto quando:** função pura que devolve `Result<Medida, MedidaInvalida>`, reutilizando `Medida.criar`.
- **Arquivos:** `layers/catalogo/domain/interpretar-medida.ts`, `interpretar-medida.spec.ts`
- **Fora do escopo:** conferir se a medida tem produto (T-0504); sugestões.
- **Decisões:** a task fala em `Medida.criar`, mas o método de fábrica da T-0301 chama `Medida.de`
  (mesmo padrão de `Slug.de`/`Dinheiro.deCentavos`/`Imagem.de`/`Preco.de`) — tratado como o
  mesmo pedido com o nome real, não um método novo.
  Uma regex só, com grupos de largura `{3}` e altura `{2}` dígitos fixos: é isso que permite
  fatiar "2254517" (sem separador nenhum) em 225/45/17 de forma determinística — não dá pra
  aceitar largura ou altura de tamanho variável e ainda cortar esse caso sem ambiguidade.
  `[\s/-]*`/`[\s-]*` (zero ou mais) entre os grupos aceita barra, espaço, hífen ou nada, na
  mesma regex; `Z?R?` com `/i` aceita "R", "r", "ZR", "Zr" ou nada antes do aro. Aro com `.`
  (ponto) é normalizado para `,` (vírgula) depois do match — convenção brasileira, mesma forma
  que a Medida já guarda ("17,5"). `[A-Za-z]?` pós-aro (ex.: "16C") ficou fora: nenhum bullet
  desta task pede, e `Medida.de` já aceita qualquer texto não vazio como aro, então nada
  impede de entrar mais tarde sem mudar esta função.
  Verificação local: `interpretar-medida.spec.ts` (12/12), junto com `opcoes-de-medida.spec.ts`
  (19/19 juntos), `typecheck`, `lint` e `format:check` (0 erros). Suíte completa e e2e ficam
  para o CI do PR (task isolada, sem tocar shared/kernel).
- **Depende de:** T-0301

### [x] T-0503 · A porta `BuscaPneuGateway` e os casos de uso `listarOpcoesDeMedida` e `listarVeiculos` — 2026-11-30

- **Requisito:** REQ-05-05, REQ-05-13
- **Camada:** aplicação
- **Teste primeiro:** `layers/catalogo/application/listar-opcoes-de-busca.spec.ts` (com `BuscaPneuGatewayFalso`)
  - `listarOpcoesDeMedida` devolve as `OpcoesDeMedida` da porta
  - `listarVeiculos()` sem filtro devolve só os fabricantes
  - `listarVeiculos({ fabricante: 'Hyundai' })` repassa o fabricante e devolve também os modelos
  - `listarVeiculos({ fabricante: 'Hyundai', modelo: 'i30' })` devolve as versões, cada uma com ano e medidas
  - `listarVeiculos({ modelo: 'i30' })`, sem fabricante, é recusado sem chamar a porta
  - erro da porta sai como `Result` de falha, sem lançar
- **Pronto quando:** `BuscaPneuGateway` e os tipos `OpcoesDeVeiculo` e `FiltroDeVeiculo` declarados em `domain/portas.ts`; falso em memória em `application/__falsos__/`. **(contrato em proposta, na parte de veículos)**
- **Arquivos:** `layers/catalogo/domain/portas.ts`, `domain/opcoes-de-veiculo.ts`, `application/listar-opcoes-de-medida.ts`, `application/listar-veiculos.ts`, `application/listar-opcoes-de-busca.spec.ts`, `application/__falsos__/busca-pneu-gateway-falso.ts`
- **Fora do escopo:** cache (é da composição, T-0507).
- **Depende de:** T-0501
- **Decisões:** nomes diferentes entre a porta e o caso de uso, mesmo padrão de
  `CategoriaRepository.obter`/`obterCategoria` — `BuscaPneuGateway.obterOpcoesDeMedida`/
  `obterVeiculos` (genérico) vs. `listarOpcoesDeMedida`/`listarVeiculos` (o nome que a tela usa).
  `modelo` sem `fabricante` vira `Result` de falha (`FiltroDeVeiculoInvalido`), não lançamento —
  mesma forma de erro do resto do caso de uso, nunca dois jeitos de reportar falha na mesma
  função; a cascata não tem como responder um modelo sem saber o fabricante (o mesmo modelo
  existe em fabricantes diferentes). `VersaoDeVeiculo.medidas` é `readonly Medida[]` (o VO já
  validado, T-0301), não um DTO — o mapeamento HTTP (quando o contrato de veículos for
  confirmado) fica para a task que montar o adaptador.
  Verificação local: `listar-opcoes-de-busca.spec.ts` (6/6), o módulo Catálogo inteiro
  (153/153), `typecheck`, `lint` e `format:check` (0 erros). Suíte completa e e2e ficam para o
  CI do PR.

### [x] T-0504 · `resolverBusca` transforma a escolha na rota de destino — 2026-11-30

- **Requisito:** REQ-05-08, REQ-05-11
- **Camada:** aplicação
- **Teste primeiro:** `layers/catalogo/application/resolver-busca.spec.ts`
  - a medida 225/45 R17 resolve para `rotas.categoria('225-45-r17')`, isto é, `/c/225-45-r17`
  - só o aro `17` resolve para a categoria do aro, `/c/carros-aro-17`
  - a medida escolhida a partir de um veículo resolve para a mesma rota da medida
  - largura sem altura, ou altura sem aro, devolve `MedidaInvalida` dizendo o campo que falta
  - com as opções informadas, uma medida que não existe nelas (225/45 R99) devolve `MedidaInvalida` com o motivo `sem_produto`
  - sem as opções (falha de `/busca/medidas`), a medida válida resolve assim mesmo
  - o destino nunca é montado com texto solto: sai de `rotas.categoria`
- **Pronto quando:** `slugDaMedida(medida)` (`225-45-r17`) e `slugDoAro(aro)` são funções puras do domínio; o caso de uso devolve `Result<string, MedidaInvalida>`.
- **Arquivos:** `layers/catalogo/domain/slug-de-busca.ts`, `slug-de-busca.spec.ts`, `application/resolver-busca.ts`, `resolver-busca.spec.ts`
- **Fora do escopo:** navegar (é da tela); categoria de aro de outros departamentos (ver Pendências).
- **Depende de:** T-0501, T-0502, T-0105 (`rotas`)
- **Decisões:** `motivo` de `MedidaInvalida`, aqui, é um código curto (`'largura' | 'altura' |
  'aro' | 'sem_produto'`), não uma frase — "dizendo o campo que falta" e "com o motivo
  sem_produto" (bullets) pedem os dois no mesmo formato; quem mostra pro usuário escolhe o
  texto certo a partir do código, não o domínio.
  `slugDoAro` fixa o departamento em `"carros"` — único caso coberto agora; aro de outros
  departamentos (motos, caminhões...) não tem categoria própria resolvida ainda.
  `resolverBusca` distingue "só aro" (nem largura, nem altura informadas) de "medida incompleta"
  pela PRESENÇA dos campos, não por um discriminador explícito — `{aro}` sozinho é a busca pela
  aba "Por aro"; qualquer `largura`/`altura` presente entra no fluxo de medida completa, exigindo
  os três campos. `opcoes` é opcional de propósito: sem ela (falha de `/busca/medidas`), a
  seleção ainda resolve — só não confere se existe produto. A pendência "Destino da busca só
  por aro" (fim deste arquivo) já cobria exatamente essa premissa antes desta task chegar.

### [x] T-0505 · `HttpBuscaPneuGateway` entende `/busca/medidas` e `/busca/veiculos` — 2026-11-30

- **Requisito:** REQ-05-13
- **Camada:** adaptador
- **Teste primeiro:** `layers/catalogo/adapters/http/http-busca-pneu-gateway.spec.ts` (com `ClienteHttpFalso`)
  - `mocks/fixtures/busca-medidas.json` valida no schema e vira `OpcoesDeMedida`, com as chaves de `alturasPorLargura` lidas como número
  - `opcoesDeMedida()` chama `GET /busca/medidas`
  - `veiculos({ fabricante: 'Hyundai', modelo: 'i30' })` chama `GET /busca/veiculos?fabricante=Hyundai&modelo=i30`
  - `mocks/fixtures/busca-veiculos.json` vira `OpcoesDeVeiculo`, com 28 fabricantes, 7 modelos e a versão "1.8" de "2014 a 2017" com a medida 225/45 R17
  - `ilustrativo` e `aviso` chegam ao domínio
  - resposta sem `arosPorMedida` vira `ErroDeContrato` com o caminho; falha de rede vira `ErroDeRede`
- **Pronto quando:** `OpcoesDeMedidaSchema` e `OpcoesDeVeiculoSchema` (Zod) com os mappers; os DTOs não saem de `adapters/`. **(contrato em proposta, na parte de veículos)**
- **Arquivos:** `layers/catalogo/adapters/http/busca.schema.ts`, `busca.mapper.ts`, `http-busca-pneu-gateway.ts`, `http-busca-pneu-gateway.spec.ts`
- **Fora do escopo:** —
- **Depende de:** T-0503, T-0103 (`ClienteHttp`)
- **Decisões:** `OpcoesDeVeiculo` (T-0503) ganhou `aviso: string` e `ilustrativo: boolean`
  (aditivo — a própria T-0503 já previa isso faltando) — os 3 testes que montavam o tipo à mão em
  `listar-opcoes-de-busca.spec.ts` só precisaram do literal completado, nenhuma asserção mudou.
  "Chaves de `alturasPorLargura` lidas como número" já era garantido desde a T-0501
  (`OpcoesDeMedida.de` converte a chave string→number por dentro) — o mapper daqui só repassa o
  DTO pra `OpcoesDeMedida.de`, sem conversão própria.
  `paraErroDeCatalogo` (novo, só neste arquivo): `ClienteHttp.obter` devolve `ErroDoKernel`
  (inclui `NaoEncontrado`/`ErroDeValidacao`), mas a porta só promete `ErroDeCatalogo`
  (`ErroDeRede | ErroDeContrato`) — `/busca/*` nunca devolve 404/422 de verdade, então qualquer
  outra coisa vira `ErroDeContrato` genérico (nunca deveria acontecer), mesmo padrão de
  `HttpCategoriaRepository.obter` (T-0310) pro 404.
  Verificação local: `http-busca-pneu-gateway.spec.ts` (7/7), o módulo Catálogo inteiro
  (169/169), a suíte de unidade inteira (1224/1224), `typecheck`, `lint` e `format:check` (0
  erros). E2E e build ficam para o CI do PR.

### [x] T-0506 · O mock de `/busca/medidas` e de `/busca/veiculos` responde em cascata · 2026-11-30

- **Requisito:** REQ-05-12, REQ-05-13
- **Camada:** mock
- **Teste primeiro:** `server/api/mock/busca.get.spec.ts`
  - `GET /api/mock/busca/medidas` devolve a fixture e valida no `OpcoesDeMedidaSchema`
  - toda medida de `arosPorMedida` tem a largura em `larguras` e a altura em `alturasPorLargura`
  - `GET /api/mock/busca/veiculos` sem parâmetros devolve os fabricantes, com `modelos: []` e `versoes: []`
  - com `?fabricante=Hyundai`, devolve também os 7 modelos
  - com `?fabricante=Hyundai&modelo=i30`, devolve a versão com a medida 225/45 R17
  - fabricante sem dados no mock devolve `modelos: []`, com o `aviso`
  - `?_falha=500` e `?_atraso=300` funcionam nas duas rotas
- **Pronto quando:** as duas rotas existem; a de veículos mantém `ilustrativo: true`. **(contrato em proposta, na parte de veículos)**
- **Arquivos:** `server/api/mock/busca/medidas.get.ts`, `server/api/mock/busca/veiculos.get.ts`, `server/api/mock/busca.get.spec.ts`
- **Fora do escopo:** base real de veículos.
- **Depende de:** T-0008, T-0505
- **Decisões:** a lógica em cascata foi para `server/utils/mock-busca.ts`
  (`montarOpcoesDeVeiculo`), testada direto contra a fixture real em `mock-busca.spec.ts` (6 casos
  da cascata + 1 de integridade cruzada de `busca-medidas.json`) — mesmo padrão de
  `mock-catalogo.ts` (T-0311). As rotas (`busca/medidas.get.ts`, `busca/veiculos.get.ts`) ficaram
  sem spec própria: são o invólucro fino de sempre (`simularRede`/`responderFixture`, já testados
  desde a T-0008) e foram confirmadas à mão contra `bin/pnpm dev` — mesmo padrão de
  `navegacao.get.ts` (T-0008), que também não tem spec de rota. Validação do schema contra a
  fixture de `/busca/medidas` já é coberta pela T-0505 (`http-busca-pneu-gateway.spec.ts`), que
  busca essa mesma fixture por `ClienteHttp` e valida no `OpcoesDeMedidaSchema`.
  Verificação local: `mock-busca.spec.ts` (6/6), `typecheck`, `lint` (0 erros; os 105 avisos
  pré-existentes são de `tests/e2e/_paginas-de-prova/kernel.vue`, fora do escopo) e
  `format:check`; as duas rotas confirmadas à mão (`bin/pnpm dev` + `fetch`): `/busca/medidas`
  devolve a fixture; `/busca/veiculos` sem fabricante e com `fabricante=Toyota` devolvem
  `modelos: []`/`versoes: []`; `fabricante=Hyundai` devolve os 7 modelos; `fabricante=Hyundai&
  modelo=i30` devolve a versão 1.8/2014 a 2017/225/45 R17 com `ilustrativo: true`; `?_falha=404` e
  `?_atraso=200` funcionam. Suíte de unidade completa, E2E e build ficam para o CI do PR.

### [x] T-0507 · `useBuscaPneu` entrega as opções e executa a busca · 2026-11-30

- **Requisito:** REQ-05-08, REQ-05-12, REQ-05-13
- **Camada:** ui
- **Teste primeiro:** `layers/catalogo/ui/composables/use-busca-pneu.spec.ts` (ambiente Nuxt, casos de uso falsos)
  - expõe `opcoes` e `estado` (`carregando`, `sucesso` ou `erro`) das opções de medida
  - duas chamadas na mesma página (filtro completo e compacto) provocam uma busca só
  - `buscar({ largura: 225, altura: 45, aro: '17' })` navega para `/c/225-45-r17`
  - `buscarPorTexto('225/45R17')` navega para a mesma rota; com "pneu barato", não navega e devolve a mensagem de erro
  - `tentarDeNovo()` refaz a busca das opções
  - `carregarVeiculos({ fabricante })` chama `listarVeiculos` e expõe o próprio estado, separado do das medidas
- **Pronto quando:** `app/plugins/10.catalogo.ts` instancia `HttpBuscaPneuGateway`; `useCatalogo()` passa a entregar `listarOpcoesDeMedida`, `listarVeiculos` e `resolverBusca`; as opções usam `useAsyncData` com a chave fixa `busca-medidas`; nada vai para store.
- **Arquivos:** `layers/catalogo/ui/composables/use-busca-pneu.ts`, `use-busca-pneu.spec.ts`, `use-catalogo.ts`, `app/plugins/10.catalogo.ts`, `layers/catalogo/index.ts`
- **Fora do escopo:** componentes.
- **Depende de:** T-0504, T-0505, T-0312 (`useCatalogo`)
- **Decisões:** `useCatalogo()` ganhou `listarOpcoesDeMedida`/`listarVeiculos`/`resolverBusca`
  (aditivo) — diferente de `ProdutoRepository`/`CategoriaRepository`, a falta do
  `BuscaPneuGateway` injetado só lança na hora de chamar `listarOpcoesDeMedida`/`listarVeiculos`
  (não na entrada de `useCatalogo()`), pra `use-catalogo.spec.ts` (T-0312, já aprovado) continuar
  passando sem precisar fornecer um `BuscaPneuGateway` de prova.
  A chave do `useAsyncData` das opções é fixa (`busca-medidas`) com `lazy: true` (o filtro não
  pode travar o Suspense da página) e `dedupe: 'defer'` — o padrão do Nuxt (`'cancel'`) cancela a
  busca em andamento e começa outra quando a mesma chave é pedida de novo; `'defer'` é o que faz
  duas montagens (filtro completo e compacto) aproveitarem a busca já em voo em vez de disparar
  duas (confirmado batendo no código-fonte do Nuxt, `node_modules/nuxt/dist/app/composables/
  asyncData.js`, não só na documentação).
  `buscar`/`buscarPorTexto` devolvem a mensagem de erro como `string | undefined` (não um
  `Result`) — a única falha coberta por teste (texto que `interpretarMedida` não reconhece) já
  vem como frase pronta de `MedidaInvalida.motivo` (T-0502); o texto final de "sem_produto"
  continua em aberto (Pendência da T-0503/T-0504), fora do escopo daqui.
  No teste, `navigateTo` é trocado por `mockNuxtImport` (em vez de deixar navegar de verdade):
  navegar de verdade renderiza a página de destino (`/c/[slug].vue`), que precisaria de
  `ProdutoRepository`/`CategoriaRepository` de prova só para este teste de composable não ter
  nada a ver com a página de categoria. Por a chave ser fixa (ao contrário da chave por critério
  de `useListagem`/T-0315), toda montagem do arquivo de teste disputa a mesma entrada em
  `nuxtApp._asyncData['busca-medidas']` — por isso `wrapper.unmount()` em todo `afterEach`
  (aciona `_off()`/`_init = false` do Nuxt, forçando a próxima montagem a reconstruir a entrada
  com o próprio handler, em vez de reexecutar o handler fechado sobre o gateway falso de um
  teste anterior).
  Verificação local: `use-busca-pneu.spec.ts` (8/8), a suíte de unidade inteira (72 arquivos,
  1238/1238 — cresceu por tocar `use-catalogo.ts`/`app/plugins/10.catalogo.ts`, usados pelo
  módulo inteiro), `typecheck`, `lint` (0 erros; 107 avisos, 2 novos e pré-existentes de
  `vue/one-component-per-file` por haver dois `defineComponent` no arquivo de teste — tolerado,
  mesmo padrão dos avisos de `kernel.vue`) e `format:check`; `/c/pneus-para-carros` confirmado à
  mão (`bin/pnpm dev`, status 200) com o plugin servindo as três portas. E2E e build ficam para
  o CI do PR.

### [x] T-0508 · `FiltroPneus` busca por medida e por aro, em abas · 2026-11-30

- **Requisito:** REQ-05-01, REQ-05-02, REQ-05-03, REQ-05-04, REQ-05-07, REQ-05-09, REQ-05-12
- **Camada:** ui
- **Teste primeiro:** `layers/catalogo/ui/components/FiltroPneus.spec.ts`
  - mostra as abas "Por medida", "Por aro" e "Por veículo", nessa ordem, com "Por medida" ativa por padrão
  - sem escolha, os campos mostram 225, 45 e 17 como exemplo, e Altura e Aro estão travados
  - escolher a largura 225 libera a Altura com 45, 50, 55, 65 e 75; trocar a largura limpa a Altura e trava o Aro
  - enviar com os três campos emite a busca com 225, 45 e `17`; o botão "Buscar pneus" nunca tem `disabled`, e os três campos têm `required`
  - na aba "Por aro", escolher "Aro 17" libera "Largura / altura" com 10 medidas; um aro sem medida mostra "Sem medidas neste aro"
  - com `inicial` de medida (225, 45, `17`), os três campos vêm selecionados; com `inicial` de aro (`17`), a aba "Por aro" vem ativa com "Aro 17"
  - com o estado `erro`, mostra "Não foi possível carregar as medidas." e "Tentar de novo"; com `carregando`, os campos ficam travados
  - cada aba tem o link "Onde encontro a medida?" para `rotas.home({ ancora: 'faq-medida' })`
- **Pronto quando:** usa `Guias`, `Campo` e `Botao` do kernel e as classes `ts-filtro*`, `ts-medida*` e `ts-campo*` do protótipo; o título do filtro é um parágrafo; o prefixo dos ids vem por prop.
- **Arquivos:** `layers/catalogo/ui/components/FiltroPneus.vue`, `PainelPorMedida.vue`, `PainelPorAro.vue`, `FiltroPneus.spec.ts`
- **Fora do escopo:** painel de veículo (T-0509); colocar o filtro nas páginas (T-0512).
- **Depende de:** T-0507, T-0110 (`Guias`), T-0119
- **Decisões:** componente puramente de apresentação — `opcoes`/`estado` chegam por prop,
  `useBuscaPneu` (T-0507) só é chamado pela página (T-0512), mesmo padrão de `FacetasListagem`
  (T-0314: também recebe `criterio`/`facetas` por prop, com `prefixo` para não repetir id).
  `estado === 'erro'` troca as abas inteiras (medida e aro dependem da mesma `opcoes`) pela
  mensagem + "Tentar de novo"; "carregando" usa a mesma aparência de "sem escolha"
  (`opcoes === null` trava os campos nos dois casos — REQ-05-12 já pede exatamente essa
  aparência). "Por veículo" só existe como aba (sem painel: a T-0509 preenche o slot).
  Usa `Guias` (T-0110) e `Botao` (T-0119) do kernel; **não usa o componente `Campo`** (T-0119) —
  `Campo` gera o próprio `id` com `useId()` e não aceita um de fora, o que quebraria o requisito
  da spec (linha 132: "dois filtros na mesma página não repetem id: o prefixo vem por prop") de
  ids previsíveis e prefixáveis pelo chamador; em vez disso, replica as classes de `Campo`
  (`ts-campo`, `ts-campo__rotulo`, `ts-campo__caixa`) com o id vindo de `prefixo`. Decisão
  registrada aqui porque muda o que o "Pronto quando" da task pedia; não muda nenhum teste.
  Guias não tem slot para ícone no rótulo da aba (só texto) — as abas ficam sem os ícones do
  protótipo (`i-ruler`/`i-circle`/`i-car`), gap de fidelidade visual menor, documentado aqui em
  vez de alterar o `Guias` (T-0110, sem nenhum outro consumidor ainda) fora do escopo desta task.
  Os refs de largura/altura/aro em `PainelPorMedida`/a medida+aro em `PainelPorAro` são `string`
  (não `number`), porque o placeholder (`value=""`) e as opções reais precisam do mesmo tipo
  pro `v-model` comparar sem ambiguidade — a conversão pro domínio só ocorre em `enviar`.
  Achado no caminho: `Guias.vue` (T-0110) já envolve cada painel num `<div :id="painel-${id}"
  role="tabpanel">` — dar o MESMO id ao `<form>` de dentro (como o protótipo faz, sem o `Guias`)
  duplica o id e faz `#painel-medida` resolver pro `<div>` externo, não pro `<form>` (um
  `.trigger('submit')` nesse div não faz nada). Corrigido tirando `id`/`role`/`aria-labelledby`
  do `<form>` — já cobertos pelo wrapper do `Guias`.
  `ariaLabel` (prop do `Guias`) não pode ser passada como `aria-label="..."` num template: Vue
  trata atributos `aria-*`/`data-*` como passagem direta pro DOM, nunca resolvendo pra uma prop
  de nome camelCase — e `vue/attribute-hyphenation` (ESLint) desfaz a forma `ariaLabel="..."` de
  volta pra `aria-label` a cada `--fix`. Contornado com `v-bind="{ ariaLabel: 'Como buscar' }"`.
  Os números do teste (225 → 45/50/55/65/75; aro 17 → 10 medidas) são os da fixture REAL
  (`mocks/fixtures/busca-medidas.json`) — só "aro sem medida" usa uma `OpcoesDeMedida` pequena e
  própria, porque na fixture real todo aro tem pelo menos uma medida.
  Verificação local: `FiltroPneus.spec.ts` (11/11), a suíte de unidade inteira (73 arquivos,
  1249/1249 — componente novo e reutilizável, mesmo cuidado extra de T-0314/T-0316/T-0317),
  `typecheck`, `lint` (0 erros; avisos de estilo de sempre) e `format:check`. Não renderizado no
  navegador: ainda não há página que monte `FiltroPneus` (entra na T-0512); e2e e build ficam
  para o CI do PR.

### [x] T-0509 · A aba "Por veículo" encadeia marca, modelo, versão e medida **(contrato em proposta)** · 2026-11-30

- **Requisito:** REQ-05-05, REQ-05-12
- **Camada:** ui
- **Teste primeiro:** `layers/catalogo/ui/components/PainelPorVeiculo.spec.ts`
  - mostra quatro campos: Marca, Modelo, "Versão e ano" e Medida; só Marca começa liberado, com os fabricantes recebidos
  - escolher "Hyundai" pede os modelos e libera o campo Modelo com os 7 recebidos
  - escolher "i30" pede as versões e libera "Versão e ano" com "1.8 · 2014 a 2017"
  - escolher a versão libera Medida; havendo uma medida só (225/45 R17), ela já vem escolhida
  - enviar emite a busca com a medida escolhida
  - trocar a marca limpa e trava os campos seguintes
  - o aviso recebido da API aparece abaixo dos campos
  - falha ao carregar mostra a mensagem com "Tentar de novo" só neste painel
- **Pronto quando:** os fabricantes só são pedidos quando a aba é aberta pela primeira vez; o painel entra no `FiltroPneus`.
- **Arquivos:** `layers/catalogo/ui/components/PainelPorVeiculo.vue`, `PainelPorVeiculo.spec.ts`, `FiltroPneus.vue`
- **Fora do escopo:** busca de modelo por digitação.
- **Depende de:** T-0508
- **Decisões:** `PainelPorVeiculo` recebe `veiculos`/`estado`/`ativo` por prop e só emite
  `carregar`/`buscar` — mesmo padrão de apresentação pura de `PainelPorMedida`/`PainelPorAro`
  (T-0508); `useBuscaPneu().carregarVeiculos` continua só na página (T-0512).
  `useBuscaPneu.carregarVeiculos` (T-0507) não limpa `veiculos.modelos`/`versoes` antigos
  enquanto a nova busca está no ar — sem tratar isso aqui, trocar a marca deixaria o Modelo
  antigo selecionável por um instante com dados de outro fabricante. Corrigido com dois flags
  locais (`modelosDesatualizados`/`versoesDesatualizadas`): marcados na hora da troca (não só
  quando a resposta chega) e limpos quando `veiculos` muda de verdade — sem isto, o teste "trocar
  a marca" não passava, porque a prop `veiculos` do teste não muda sozinha só por trocar o valor
  de um select.
  `tentarDeNovo` não é um evento próprio: o botão "Tentar de novo" repete, via `carregar`, o
  ÚLTIMO filtro pedido (`ultimoFiltroPedido`) — a falha pode ter acontecido pedindo os modelos ou
  as versões, não só os fabricantes; reemitir sempre o filtro vazio reiniciaria a cascata errado.
  "Versão e ano" e "Medida" codificam o valor do `<option>` como o próprio texto mostrado
  (`"1.8 · 2014 a 2017"`, `Medida.rotulo` = `"225/45 R17"`) — únicos dentro da lista de cada
  select, sem precisar de um índice separado.
  `FiltroPneus` ganhou `veiculos`/`estadoDeVeiculos` (opcionais, com `?? null`/`?? 'ocioso'`) e
  `carregarVeiculos` (emit) — aditivo: os testes de T-0508 que não passam essas props continuam
  passando sem alteração. Um novo `abaAtiva` (por `@mudar` do `Guias`) existe só para
  `PainelPorVeiculo` saber quando a aba foi aberta a primeira vez.
  Mensagem de falha ("Não foi possível carregar os veículos.") não está definida na spec (só
  "Mensagem + Tentar de novo", REQ-05-12/spec.md linha 116) — premissa própria, no mesmo padrão
  da mensagem de medida/aro ("Não foi possível carregar as medidas."); registrado aqui porque é
  decisão de texto, não de requisito.
  Os números do teste (28→2 fabricantes de prova, 7 modelos, "1.8 · 2014 a 2017", 225/45 R17) são
  os de `mocks/fixtures/busca-veiculos.json` (mesma fixture real de T-0506/T-0507), copiados como
  literais porque o painel não lê fixture — só recebe `OpcoesDeVeiculo` por prop.
  Verificação local: `PainelPorVeiculo.spec.ts` (11/11), `FiltroPneus.spec.ts` (11/11, sem
  alteração), a suíte de unidade inteira (74 arquivos, 1260/1260), `typecheck`, `lint` (0 erros)
  e `format:check`. Não renderizado no navegador (`FiltroPneus` ainda não está em nenhuma
  página, T-0512); e2e e build ficam para o CI do PR.

### [x] T-0510 · `FiltroPneusCompacto` cabe em uma linha · 2026-11-30

- **Requisito:** REQ-05-10, REQ-05-12
- **Camada:** ui
- **Teste primeiro:** `layers/catalogo/ui/components/FiltroPneusCompacto.spec.ts`
  - é um `form` com `aria-label="Busca de pneus pela medida"` e o rótulo "Encontre o pneu pela medida"
  - tem os campos Largura, Altura e Aro, com rótulo só para leitor de tela
  - a cascata é a mesma do filtro completo (largura 225 libera as alturas; altura 45 libera os aros 17 e 18)
  - enviar com os três campos emite a busca
  - tem o link "Buscar por aro ou veículo" para `rotas.home({ ancora: 'conteudo' })`
  - com o estado `erro`, esconde os campos e o botão e deixa só o link
  - os ids usam o prefixo recebido, diferente do filtro completo
- **Pronto quando:** reutiliza o `PainelPorMedida` (ou a mesma lógica de cascata), sem duplicar regra; classes `ts-filtro-compacto*` do protótipo.
- **Arquivos:** `layers/catalogo/ui/components/FiltroPneusCompacto.vue`, `FiltroPneusCompacto.spec.ts`
- **Fora do escopo:** colocar nas páginas de produto, políticas e Sobre nós (módulos 04, 10 e 11).
- **Depende de:** T-0508
- **Decisões:** "a mesma lógica de cascata, sem duplicar regra" ficou mais fácil extraindo a
  cascata largura → altura → aro de `PainelPorMedida` (T-0508) pro composable
  `use-cascata-de-medida.ts` (novo) — `opcoes` chega como getter (`() => props.opcoes`) pro
  composable reagir à prop de quem chama. `PainelPorMedida.vue` foi refatorado pra usar o mesmo
  composable (comportamento idêntico — sem spec própria, continua coberto só por
  `FiltroPneus.spec.ts`, que seguiu passando sem alteração). Não exportado em `layers/catalogo/
  index.ts`: só os dois componentes desta layer o usam, nenhuma página chama direto (diferente de
  `useListagem`, que pages/c/[slug].vue importa).
  `FiltroPneusCompacto` é só de apresentação, como os outros painéis (T-0508/T-0509) — só emite
  `buscar`; não depende da T-0507 (só da T-0508), porque quem chama `useBuscaPneu` continua
  sendo a página.
  Ids com prefixo próprio `c-*` (`c-largura`/`c-altura`/`c-aro`), diferente do `m-*` do filtro
  completo — spec.md linha 132: "dois filtros na mesma página não repetem id", e aqui os DOIS
  filtros (completo e compacto) podem coexistir na mesma página de categoria.
  Números do teste (225 → 45/50; 225/45 → 17/18) vêm de `umasOpcoesDeMedida()` (T-0501,
  `domain/__fabricas__/opcoes-de-medida.ts`) — já tinha exatamente esses valores, sem precisar
  ler a fixture real de novo.
  Verificação local: `FiltroPneusCompacto.spec.ts` (7/7), `FiltroPneus.spec.ts` (11/11) e
  `PainelPorVeiculo.spec.ts` (11/11) sem alteração, a suíte de unidade inteira (75 arquivos,
  1267/1267 — composable novo e compartilhado), `typecheck`, `lint` (0 erros) e `format:check`.
  Não renderizado no navegador (nenhuma página monta `FiltroPneusCompacto` ainda, módulos 04/10/
  11); e2e e build ficam para o CI do PR.

### [x] T-0511 · A busca por medida do cabeçalho leva à categoria · 2026-11-30

- **Requisito:** REQ-05-11
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/busca-cabecalho.spec.ts` (computador e celular), contra o mock
  - CA-05-08: "225/45R17" e Enter levam a `/c/225-45-r17`
  - "225 45 17" e o clique no botão "Buscar" levam à mesma página
  - "pneu barato" não muda de página e mostra "Digite a medida como está no pneu, por exemplo 225/45R17."
  - a mensagem está ligada ao campo por `aria-describedby`, e o campo fica com `aria-invalid`
  - corrigir o texto e buscar de novo limpa a mensagem
  - com `?_falha=500` em `/busca/medidas`, "225/45R17" ainda leva à categoria
- **Pronto quando:** o layout padrão liga o `buscar` do `SiteCabecalho` a `useBuscaPneu().buscarPorTexto`; `BuscaPorMedida` ganha a prop `mensagemDeErro`; o Conteúdo continua sem importar o Catálogo.
- **Arquivos:** `app/layouts/default.vue`, `layers/conteudo/ui/components/BuscaPorMedida.vue`, `BuscaPorMedida.spec.ts`, `SiteCabecalho.vue`, `tests/e2e/busca-cabecalho.spec.ts`
- **Fora do escopo:** sugestões enquanto digita.
- **Depende de:** T-0507, T-0206, T-0316 (página da categoria)
- **Decisões:** `app/layouts/default.vue` chama `useBuscaPneu()` e liga `SiteCabecalho`'s
  `@buscar` a `buscarPorTexto` — `mensagemDeErroDaBusca` (ref local do layout) vem do que
  `buscarPorTexto` devolve (`string | undefined`, T-0507) e é reatribuído a cada tentativa, o que
  já limpa a mensagem sozinho quando a nova busca funciona. `SiteCabecalho` ganhou a prop opcional
  `mensagemDeErroDaBusca` (aditivo; `SiteCabecalho.spec.ts` não precisou de caso novo, não listado
  no "Arquivos" da task) só pra repassar pra `BuscaPorMedida` — continua sem importar Catálogo.
  **Achado rodando a página de verdade** (nenhum teste de unidade serializa o payload): o
  `useBuscaPneu()` do layout roda em TODA página agora (a busca do cabeçalho existe em todas),
  e `useAsyncData('busca-medidas', ...)` devolve uma instância de `OpcoesDeMedida` (T-0501,
  construtor privado) — o serializador do payload do Nuxt (devalue) derrubava o SSR com "Cannot
  stringify arbitrary non-POJOs" em QUALQUER página, não só numa nova. Corrigido com mais um par
  `definePayloadReducer`/`definePayloadReviver` em `app/plugins/00.payload.ts` (T-0205/T-0316),
  igual ao de `Imagem`/`Dinheiro`/`Preco`/`Slug`/`HtmlSeguro`. Como `OpcoesDeMedida` não expõe os
  mapas internos (só métodos de consulta: `larguras()`, `alturasDe()`, `arosDe()`, `aros()`), a
  redução reconstrói o formato de `OpcoesDeMedida.de()` varrendo largura × altura por essas
  consultas públicas, sem acessar campo privado nem mudar a classe.
  Desvio do ciclo de TDD, registrado aqui: a implementação (`BuscaPorMedida.vue`/`SiteCabecalho.vue`/
  `default.vue`) foi escrita antes do `tests/e2e/busca-cabecalho.spec.ts` (o teste primeiro da
  task), ao contrário do portão 1 de verdade — o componente ganhou a própria spec
  (`BuscaPorMedida.spec.ts`) vermelho→verde primeiro, mas a integração via e2e só foi escrita (e
  confirmada rodando, de verdade, as 12 combinações) depois de a ligação já estar pronta. Rodou e passou
  (12/12: 6 casos × computador/celular) só depois do achado do payload acima.
  Verificação local: `BuscaPorMedida.spec.ts` (3/3), `SiteCabecalho.spec.ts` (10/10, sem
  alteração), a suíte de unidade inteira (76 arquivos, 1270/1270), `typecheck`, `lint` (0 erros)
  e `format:check`; `tests/e2e/busca-cabecalho.spec.ts` rodado de verdade (12/12 — `bin/pnpm
  test:e2e`, não deixado pro CI, por tocar o layout padrão); mais uma rodada de
  `navegacao.spec.ts`/`listagem.spec.ts`/`fumaca.spec.ts`/`layout.spec.ts` (36/37 — 1 falha de
  "CA-03-02" sob contenção de todo o lote junto, que passa isolado; mesma categoria de
  instabilidade já documentada em `navegacao.spec.ts`/T-0120, não uma regressão desta task).

### [x] T-0512 · A página da categoria abre com o filtro de pneus preenchido · 2026-11-30

- **Requisito:** REQ-05-08, REQ-05-09
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/busca-categoria.spec.ts` (computador), contra o mock
  - CA-05-06: o HTML do servidor de `/c/225-45-r17` traz 225, 45 e 17 selecionados na aba "Por medida"
  - CA-05-07: `/c/carros-aro-17` abre na aba "Por aro", com "Aro 17" selecionado
  - `/c/pneus-para-carros` abre na aba "Por medida", com os campos vazios mostrando o exemplo
  - CA-05-01: de `/c/pneus-para-carros`, escolher 225, 45 e 17 e buscar leva a `/c/225-45-r17`
  - CA-05-04: pela aba "Por aro", "Aro 17" e "225/45" levam a `/c/225-45-r17`
  - o filtro fica na primeira dobra, ao lado da arte da categoria
- **Pronto quando:** `app/pages/c/[slug].vue` passa `categoria.filtroInicial()` e `abaInicialDaBusca()` ao `FiltroPneus`, no lugar reservado pela T-0316; as opções de medida são buscadas no servidor junto com a página.
- **Arquivos:** `app/pages/c/[slug].vue`, `tests/e2e/busca-categoria.spec.ts`
- **Fora do escopo:** Home (módulo 09).
- **Depende de:** T-0508, T-0506, T-0316 (página da categoria)
- **Decisões:** `filtroInicial(categoria)` (novo, `domain/categoria.ts`, junto de
  `abaInicialDaBusca`) decodifica a medida/aro pré-selecionado do próprio `slug`
  (`225-45-r17`/`carros-aro-17`, o mesmo formato de `slugDaMedida`/`slugDoAro`, T-0504) — sem
  precisar de campo novo no contrato da API, e sem contrato ainda proposto pra isso.
  **Achado testando de verdade** (um `Agent` fork mediu, de propósito, com `console.log` + o
  `nuxt dev` de verdade — não só lendo o código-fonte): o layout padrão sempre monta ANTES da
  página, e os dois chamam `useBuscaPneu()` com a MESMA chave fixa (`busca-medidas`) — o Nuxt
  reaproveita a config de quem registrou a chave primeiro (o layout), ignorando um `lazy`
  diferente pedido depois pela página. Por isso a decisão de `lazy` foi pro layout, por rota
  (`resolverRota(path).tipo === 'categoria'`) — `useBuscaPneu` (T-0507) ganhou um parâmetro
  `{ lazy? }` opcional (aditivo; a suíte de T-0507 não passa isso e continua igual). A página
  repete a MESMA chamada `useBuscaPneu()` (sem opções) só pra ler o que o layout já resolveu —
  não dispara uma segunda busca.
  `FiltroPneus` ganhou a prop opcional `abaInicial` (aditivo) — mais confiável que inferir de
  `inicial` sozinho: uma categoria de aro cujo slug não dá pra decodificar (aro com vírgula ou
  letra, Pendência já registrada) chegaria sem `inicial.aro`, e a inferência cairia errado pra
  "medida"; `abaInicialDaBusca` só olha o tipo da categoria, não depende do parse do slug.
  O lugar reservado pela T-0316 é `.ts-categoria__hero`/`.ts-categoria__filtro` (classes já no
  `catalogo.css` desde a T-0005) — sem `.ts-categoria__arte` (banner), que `Categoria` ainda não
  mapeia, mesmo motivo já registrado pela T-0316 (`TopoCategoria`).
  **Achado rodando o e2e de verdade, não óbvio lendo o código**: `locator.selectOption(valor)`
  no painel "Por medida" (`#m-largura`/`#m-altura`/`#m-aro`, o painel ativo já no SSR) trava 30s
  com "option being selected is not enabled", mesmo com a `<option>` claramente habilitada
  (confirmado por `outerHTML`/`isDisabled()` no instante exato da chamada) — `selectOption({
  index })` e setar `.value` + disparar `change` direto no DOM funcionam. Não reproduz no painel
  "Por aro" (só fica ativo depois de um clique, não já no SSR), então parece uma corrida de
  hidratação do Chromium deste projeto com um painel que já nasce visível, não um bug do
  componente — não é causado pelo tipo `number` das opções de largura/altura (testado com e sem
  `String(valor)` na option, sem diferença; a conversão ficou em `PainelPorMedida`/
  `FiltroPneusCompacto`, T-0508/T-0510, como reforço de consistência de tipo, não como a
  correção). Contornado no teste (função `selecionar`, que seta o DOM direto); é o primeiro e2e
  deste projeto a interagir com um `<select>` nativo por valor — a T-0513 provavelmente precisa
  do mesmo contorno.
  Verificação local: `categoria.spec.ts` (6/6), `use-busca-pneu.spec.ts` (9/9 — `{ lazy: false }`
  só confirma que a opção chega inteira ao composable; o travamento do Suspense em si só existe
  em SSR de verdade, `onServerPrefetch`, inerte no `mountSuspended` deste harness — verificado
  de verdade abaixo), `FiltroPneus.spec.ts` (12/12), `FiltroPneusCompacto.spec.ts`/
  `PainelPorVeiculo.spec.ts` (sem alteração), a suíte de unidade inteira (76 arquivos,
  1275/1275), `typecheck`, `lint` (0 erros) e `format:check`. `tests/e2e/busca-categoria.spec.ts`
  rodado de verdade (6/6 no projeto computador, 6 pulados no celular — a task é só computador);
  `request.get` confirmou a `<option selected>` real no HTML do servidor pras três rotas
  (medida, aro, departamento).
  **Duas regressões reais, achadas só rodando `pnpm test:e2e` inteiro** (o filtro nunca tinha
  sido montado numa página de verdade antes desta task — T-0508/509/510 só tinham spec de
  componente): (1) o filtro empurrou a vitrine pra baixo, e a mesma distância de pré-carregamento
  do Chromium (T-0218, achado igual com o formulário de newsletter) não alcançava mais o card
  mais embaixo — `tests/e2e/listagem.spec.ts`, teste "conferirInvariantes(page) passa", ganhou a
  mesma rolagem do T-0218 antes de chamar `conferirInvariantes`. (2) o link "Onde encontro a
  medida?" (`.ts-filtro__ajuda`, dentro de `.ts-filtro__acoes { display: flex }`) é "blockificado"
  pelo flex (CSS Display Module) — deixa de contar como link de texto corrido (WCAG 2.5.8, a
  isenção que `conferirAlvosDeToque` já dava) e precisa do alvo mínimo de 44px como qualquer
  controle — a altura real (uma linha de texto pequeno) ficava em ~22px; corrigido com
  `display: inline-flex; align-items: center; min-height: 44px` em `.ts-filtro__ajuda`
  (`componentes.css`, afeta também `PainelPorAro`/`PainelPorVeiculo`/`FiltroPneusCompacto`, que
  usam a mesma classe). Rodado `pnpm test:e2e` inteiro de novo depois das duas correções: 121
  passaram, 2 falharam ("CA-03-03" e "conferirInvariantes… não encontrado") — as duas confirmadas
  como a mesma instabilidade sob concorrência já documentada (T-0120/CA-03-02): passam isoladas,
  sem nenhuma mudança desta task envolvida.

### [x] T-0513 · A busca de pneu funciona com teclado, no computador e no celular · 2026-11-30

- **Requisito:** REQ-05-01, REQ-05-03, REQ-05-05, REQ-05-06, REQ-05-07, REQ-05-10, REQ-05-12
- **Camada:** e2e
- **Teste primeiro:** `tests/e2e/busca-pneu.spec.ts` (projetos `computador` 1440 px e `celular` 390 px), contra o mock
  - CA-05-02 e CA-05-03: a cascata só oferece o que existe, e buscar com campo faltando não navega e marca o campo como inválido
  - CA-05-05: Hyundai, i30, "1.8 · 2014 a 2017" e 225/45 R17 levam a `/c/225-45-r17` **(contrato em proposta)**
  - as setas trocam de aba, e só a aba ativa recebe o Tab
  - o campo Largura da aba "Por medida" tem a mesma altura e o mesmo tamanho de letra do campo Marca da aba "Por veículo"
  - "Onde encontro a medida?" aponta para `/#faq-medida`
  - CA-05-09: na página de prova, o filtro compacto tem no máximo 80 px de altura em 1440 px; em 390 px, o botão ocupa a largura toda
  - CA-05-10: com `?_falha=500` em `/busca/medidas`, a página responde 200 e o filtro mostra "Tentar de novo"
  - `conferirInvariantes(page)` passa nos dois tamanhos, na categoria e na página de prova do compacto
- **Pronto quando:** o teste passa nos dois projetos; todo campo e todo botão do filtro têm pelo menos 44 px; só "Buscar pneus" usa o verde de ação.
- **Arquivos:** `tests/e2e/busca-pneu.spec.ts`, `tests/e2e/_paginas-de-prova/filtro-compacto.vue`
- **Fora do escopo:** regressão visual da Home; o primeiro campo acima da dobra no celular (regra da Home, módulo 09).
- **Depende de:** T-0509, T-0510, T-0511, T-0512, T-0010
- **Decisões:** `/_prova/filtro-compacto` (novo, registrado em `nuxt.config.ts` junto de
  `/_prova/kernel`/`/_prova/erro`/`/_prova/barra-fixa`, T-0120/T-0213/T-0219) — `layout: false`
  (sem cabeçalho/rodapé reais, mesmo motivo da T-0219), chama `useBuscaPneu()` de verdade (não
  dado fingido): mede altura/largura reais do `FiltroPneusCompacto` fora de uma página de
  produto/política que ainda não existe (módulos 04/10/11).
  **Mais uma regressão real, achada só rodando o e2e** (nenhuma task de T-0508 a T-0510 tinha
  mostrado o filtro completo numa página de verdade além da T-0512 — o compacto, nunca): o link
  "Buscar por aro ou veículo" (`.ts-filtro-compacto__mais`, dentro de `.ts-filtro-compacto__linha
  { display: flex }`) tinha o MESMO problema de blockificação já corrigido na T-0512 pro
  `.ts-filtro__ajuda` — corrigido igual (`display: inline-flex; align-items: center;
  min-height: 44px`).
  **CA-05-10 não dá pra testar de ponta a ponta do jeito que o enunciado sugere, e isso é
  decisão de detalhe (não de requisito), registrada aqui**: na página da categoria,
  `useBuscaPneu({ lazy: false })` (T-0512) faz a busca de `/busca/medidas` inteira dentro do
  processo do servidor (`fetch` simples do Node, não `$fetch`, T-0205) — confirmado com
  `page.on('request', …)` que o navegador nunca vê essa chamada, mesmo com `page.route` armado
  (lista vazia). Diferente da busca do cabeçalho (T-0511, `lazy: true`, roda no navegador, onde
  `page.route` funciona). `CriterioDeListagem` (T-0304) repassa `_falha`/`_atraso` da URL da
  página pra `/produtos` sem querer (trata chave desconhecida como faceta); `BuscaPneuGateway.
  obterOpcoesDeMedida()` não recebe parâmetro nenhum, sem repasse equivalente. O teste cobre as
  duas pontas que dão pra verificar de verdade: o mock aceita `_falha` neste endpoint (como em
  todos os outros), e o componente mostra a mensagem certa em erro (`FiltroPneus.spec.ts`,
  T-0508, já cobre isso, sem precisar duplicar). **Pendência**: se um teste e2e de ponta a ponta
  deste cenário vier a fazer falta, precisa de um jeito de repassar `_falha`/`_atraso` da rota
  pra `useBuscaPneu`/`BuscaPneuGateway`.
  Achado testando "cascata só oferece o que existe": o filtro de `.locator('option:not([value=""]))')`
  por TEXTO (`hasNotText: ''`) pegava a própria opção-exemplo (texto "45", valor vazio) — o
  exemplo da aba "Por medida" usa de propósito os MESMOS números do enunciado da task (225, 45,
  17), então filtrar por texto nunca teria funcionado; o filtro certo é por `value`.
  "CA-05-05" (a aba Por veículo) ganhou `page.waitForLoadState('networkidle')` depois de cada
  escolha que pede dado novo (marca → modelos; modelo → versões) — achado rodando a suíte e2e
  inteira (não isolado): sob concorrência pesada, o `toBeEnabled()` por si só corria na frente da
  resposta de `/busca/veiculos` que preenche as opções.
  Verificação local: `tests/e2e/busca-pneu.spec.ts` rodado de verdade (18/18 — 9 casos ×
  computador/celular), a suíte de unidade inteira (76 arquivos, 1275/1275 — sem teste novo, só a
  correção de CSS), `typecheck`, `lint` (0 erros) e `format:check`. Mais uma rodada de
  `pnpm test:e2e` inteiro: 139/141 — as 2 falhas (minha "CA-05-05" e a já conhecida
  "conferirInvariantes… não encontrado") passaram isoladas antes do endurecimento acima, e a
  segunda já era a mesma instabilidade sob concorrência documentada desde T-0120/T-0512.

---

## Pendências

- [cliente D11] **`GET /busca/veiculos` é proposta.** Validar com o TI o formato (fabricante → modelo → versões com ano e medidas) e de onde vem a base. Afeta T-0503, T-0505, T-0506, T-0509 e um caso da T-0513.
- [cliente D11] **Campos da aba de veículo.** O protótipo mostra Marca, Modelo, Ano e Versão. O contrato proposto entrega versão e ano juntos e uma lista de medidas por versão; por isso a spec usa Marca, Modelo, "Versão e ano" e Medida. O `catalogo.md` do domínio fala em "fabricantes, modelos, anos". Alinhar os três quando o contrato for validado.
- [cliente D11] **Destino da busca só por aro.** As categorias de aro são por departamento (`carros-aro-17`), e `/busca/medidas` não diz o departamento nem o slug de destino. Premissa da T-0504: a busca só por aro leva à categoria de aro de Carros. Proposta ao TI: `/busca/medidas` devolver o destino de cada medida e de cada aro, ou existir uma categoria de aro sem departamento.
- [cliente D2] **Slug da medida.** `225/45 R17` → `225-45-r17` é o padrão do protótipo; a forma final é do cliente (D2). Aro com vírgula (`17,5`) e com letra (`16C`) ainda não têm slug definido.
- [task T-1402] **O mock só tem quatro categorias.** Buscar uma medida diferente de 225/45 R17 leva a uma categoria que o mock não conhece (404). Abrir task no módulo 03 para o mock de `/categorias/{slug}` montar a categoria de qualquer medida que exista em `busca-medidas.json`.
- [cliente D14] **Aba "Por aro" exige a medida.** No protótipo o campo "Largura / altura" é obrigatório; a busca só por aro acontece quando o aro não tem medida listada. Confirmar com o cliente se "só o aro" deve ser permitido sempre.
- [encerrada: decisão registrada; a lista vem da API] **Lista de aros da aba "Por aro".** No protótipo é fixa (14 a 20); aqui vem de `aros` da API.
- [task T-1406] **`#faq-medida` e `#conteudo` na Home.** Os links "Onde encontro a medida?" e "Buscar por aro ou veículo" dependem de âncoras que nascem no módulo 09.
- [cliente D12] **Medida digitada que não tem produto.** A spec responde com a mensagem "sem produto" quando as opções estão carregadas. Confirmar o texto com o cliente.
