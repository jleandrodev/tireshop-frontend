# Tasks 08 — Comparar pneus

Spec: [spec.md](spec.md). Ciclo e portões: [../README.md](../README.md).

Ordem: de cima para baixo. Uma task por vez. Os valores dos casos vêm de `produtos-comparar.json`:
3084 Hankook (R$ 502,55 à vista, 91V, treadwear 320, nota 4,9), 3026 Bridgestone (R$ 498,75, 91W,
treadwear 380, nota 4,6) e 4223 Firestone (R$ 445,55, 91W, treadwear 200, nota 4,8), os três 225/45 R17.

---

### [x] T-0801 · `Comparacao` guarda de 2 a 4 pneus, sem repetir — 2026-12-01

- **Requisito:** REQ-08-01, REQ-08-02
- **Camada:** domínio
- **Teste primeiro:** `layers/catalogo/domain/comparacao.spec.ts`
  - começa vazia; `podeComparar()` é falso com 0 e com 1, e verdadeiro com 2
  - `adicionar('3084')` duas vezes mantém um só
  - com 4 pneus, `estaCheia()` é verdadeiro e `adicionar` devolve `ComparacaoCheia`
  - `remover('3026')` mantém a ordem dos outros; `limpar()` esvazia
  - `contem('3084')` diz se o pneu está escolhido
  - `deTexto('3084,3026,3084, ,4223,1,2')` vira 3084, 3026, 4223 e 1: sem repetidos, sem vazios, só os 4 primeiros
  - `paraTexto()` devolve "3084,3026,4223"; vazia devolve texto vazio
  - cada operação devolve uma nova `Comparacao` (imutável)
- **Pronto quando:** `Comparacao` e `ComparacaoCheia` publicados em `layers/catalogo/index.ts`; o máximo (4) e o mínimo (2) são constantes com nome.
- **Arquivos:** `layers/catalogo/domain/comparacao.ts`, `comparacao.spec.ts`, `index.ts`
- **Fora do escopo:** ler a URL ou a sessão (T-0808, T-0810).
- **Depende de:** T-0101
- **Decisões:** `Comparacao` é classe congelada com `vazia()`, `de(ids)` (normaliza: sem espaços, vazios e repetidos, só os 4 primeiros) e `deTexto`; `adicionar` de um repetido devolve sucesso sem mudar nada (cheia ou não). Constantes `MAXIMO_DA_COMPARACAO` e `MINIMO_DA_COMPARACAO`. `ComparacaoInsuficiente` (usado pela T-0805) mora no mesmo arquivo.

### [x] T-0802 · As linhas da tabela são montadas a partir dos produtos — 2026-12-01

- **Requisito:** REQ-08-07, REQ-08-12
- **Camada:** domínio
- **Teste primeiro:** `layers/catalogo/domain/linhas-da-comparacao.spec.ts`
  - gera as 15 linhas de valor, na ordem: preço à vista, parcelado, frete, medida, índice de carga, índice de velocidade, treadwear, tração, temperatura, construção, desenho, run flat, garantia, nota dos clientes e fotos em 360°
  - a célula do 3084 em "Preço à vista" traz "R$ 502,55"; em "Parcelado", "12x de R$ 44,08 sem juros" e "Total R$ 529,00"
  - "Índice de carga" traz "91: até 615 kg por pneu"; "Índice de velocidade", "V: até 240 km/h"
  - treadwear, tração, temperatura e construção saem de `ficha` pelo rótulo ("320", "A", "A", "Radial")
  - valor ausente (o desenho do 3026, um índice nulo) vira "—"
  - produto sem estoque tem "—" em preço à vista e em parcelado
  - cada célula traz, quando a linha é comparável, o valor numérico para a comparação (50255 centavos, 615 kg, 240 km/h, 320, 4,9)
- **Pronto quando:** `linhasDaComparacao(produtos)` é função pura e devolve rótulo, critério (`menor`, `maior` ou nenhum) e células na ordem dos produtos.
- **Arquivos:** `layers/catalogo/domain/linhas-da-comparacao.ts`, `linhas-da-comparacao.spec.ts`
- **Fora do escopo:** etiqueta do INMETRO e ações (são linhas fixas da tela, T-0812).
- **Depende de:** T-0401
- **Decisões:** `Produto` ganhou `runFlat` e `desenho` (já estavam no contrato, em `ProdutoResumo`; o mapper os traz, e `desenho` nulo ou vazio vira ausência): o contrato não mudou. A linha do treadwear tem o rótulo do protótipo, "Treadwear (durabilidade)"; a chave de cada linha (`precoAVista`, `indiceCarga`…) é o que a tela e os testes usam. Detalhes: "5% de desconto no Pix, boleto ou 1x no cartão" (do `descontoPercentual`) no à vista e "31 avaliações" na nota. Nota só com `temAvaliacao()` (total > 0, regra do módulo 07). Fábricas `domain/__fabricas__/comparacao.ts` espelham `produtos-comparar.json`, para os testes de `ui/`.

### [x] T-0803 · A comparação aponta o melhor valor, as linhas iguais e as medidas diferentes — 2026-12-01

- **Requisito:** REQ-08-08, REQ-08-09, REQ-08-10
- **Camada:** domínio
- **Teste primeiro:** `layers/catalogo/domain/analise-da-comparacao.spec.ts`
  - em "Preço à vista", o melhor é o 4223 (R$ 445,55, o menor)
  - em "Índice de velocidade", os melhores são 3026 e 4223 (empate em 270 km/h)
  - em "Treadwear", o melhor é o 3026 (380); em "Nota dos clientes", o 3084 (4,9)
  - em "Índice de carga" (615 kg nos três), ninguém é o melhor
  - célula sem valor ("—") nunca é a melhor e não derruba a conta
  - `linhasIguais` marca frete, medida, índice de carga, construção, run flat, garantia e fotos em 360°, e não marca o preço
  - `medidasDiferentes` é falso para os três de 225/45 R17 e verdadeiro ao trocar um por um 205/55 R17
- **Pronto quando:** `melhorPorLinha`, `linhasIguais` e `medidasDiferentes` são funções puras sobre o resultado da T-0802; o texto do aviso de medidas é uma constante do domínio.
- **Arquivos:** `layers/catalogo/domain/analise-da-comparacao.ts`, `analise-da-comparacao.spec.ts`
- **Fora do escopo:** esconder linha na tela (T-0812).
- **Depende de:** T-0802
- **Decisões:** `medidasDiferentes` também trabalha sobre as linhas (a linha `medida`), como as outras duas. Linha com um só valor (ex.: um pneu sem estoque) não realça ninguém. `linhasIguais` compara texto e detalhe; com menos de 2 produtos, nenhuma linha é "igual". Constante `AVISO_DE_MEDIDAS_DIFERENTES`.

### [x] T-0804 · O resumo "Qual escolher?" indica três destaques — 2026-12-01

- **Requisito:** REQ-08-13
- **Camada:** domínio
- **Teste primeiro:** `layers/catalogo/domain/resumo-da-comparacao.spec.ts`
  - "Menor preço" aponta o 4223, com "R$ 445,55 à vista"
  - "Melhor avaliado" aponta o 3084, com "4,9 de 5"
  - "Maior índice de carga" com empate aponta o primeiro da ordem escolhida (3084), com "até 615 kg"
  - produto sem estoque não concorre ao menor preço; produto sem avaliação não concorre ao melhor avaliado
  - com menos de 2 produtos, o resumo é vazio
  - o resumo vem marcado como `ilustrativo`
- **Pronto quando:** `resumoDaComparacao(produtos)` é função pura; a regra é a do protótipo, registrada como premissa (dúvida D5).
- **Arquivos:** `layers/catalogo/domain/resumo-da-comparacao.ts`, `resumo-da-comparacao.spec.ts`
- **Fora do escopo:** regra editorial do cliente.
- **Depende de:** T-0401
- **Decisões:** Cada destaque traz `tipo`, `rotulo` ("Menor preço:"), `produtoId`, `nome` (o completo, como no protótipo) e `valor`. Sem nenhum candidato a um destaque, ele não aparece. `ilustrativo: true` sempre. Regra do protótipo, registrada como premissa (D5).

### [x] T-0805 · Caso de uso `compararProdutos` — 2026-12-01

- **Requisito:** REQ-08-01, REQ-08-17
- **Camada:** aplicação
- **Teste primeiro:** `layers/catalogo/application/comparar-produtos.spec.ts` (com `ProdutoRepositoryFalso`)
  - com 3084, 3026 e 4223, devolve os três `Produto` na ordem pedida, mesmo que a porta devolva em outra
  - com 1 código, devolve `ComparacaoInsuficiente` e **não** chama a porta
  - nunca pede mais de 4 códigos à porta
  - código que a porta não devolve (9999) entra em `naoEncontrados`, e os outros vêm normalmente
  - se sobrar só 1 produto, devolve sucesso com 1 (a tela mostra o estado de menos de 2)
  - erro de rede sai como `Result` de falha, sem lançar
- **Pronto quando:** `criarCompararProdutos(produtos)` devolve `{ produtos, naoEncontrados }`; o falso ganha `porIds`.
- **Arquivos:** `layers/catalogo/application/comparar-produtos.ts`, `comparar-produtos.spec.ts`, `application/__falsos__/produto-repository-falso.ts`
- **Fora do escopo:** linhas e realces (já são do domínio).
- **Depende de:** T-0801, T-0401, T-0306
- **Decisões:** A porta ganhou `porIds(ids)` com o erro `ErroDaComparacao = ErroDeCatalogo | ErroDeValidacao` (o 422 da API). O falso devolve os produtos programados na ordem em que foram programados (não na pedida), para provar a reordenação; tem `programarFalhaDePorIds` e `chamadasDePorIds`.

### [x] T-0806 · Caso de uso `listarCandidatos`, a lista do seletor — 2026-12-01

- **Requisito:** REQ-08-03
- **Camada:** aplicação
- **Teste primeiro:** `layers/catalogo/application/listar-candidatos.spec.ts` (com `ProdutoRepositoryFalso`)
  - com a medida "225/45 R17", pede à porta essa medida, sem categoria, com 48 por página
  - repassa marca e faixa de preço quando escolhidas; filtro vazio não é enviado
  - devolve os itens (`ProdutoResumo`) e as opções dos três filtros, tiradas das facetas `medida`, `marca` e `preco`
  - opção de faceta com total 0 não vira opção de filtro
  - lista vazia é sucesso, com as opções
  - erro da porta sai como `Result` de falha
- **Pronto quando:** `criarListarCandidatos(produtos)`; o tamanho 48 é uma constante com nome; `listarProdutos` (12 por página) não é alterado.
- **Arquivos:** `layers/catalogo/application/listar-candidatos.ts`, `listar-candidatos.spec.ts`, `layers/catalogo/domain/criterio-de-listagem.ts` (critério de seletor), `criterio-de-listagem.spec.ts`
- **Fora do escopo:** paginar a lista do seletor (acima de 48, fica a pendência).
- **Depende de:** T-0306, T-0303
- **Decisões:** `CriterioDeListagem.doSeletor(filtro)` e `POR_PAGINA_DO_SELETOR` (48) no domínio. A opção com total 0 não vira opção, **a não ser a escolhida** (o `select` não perde o valor quando a combinação fica sem pneu). Fora da task, mas preciso para o seletor e o e2e: o mock de `/produtos` ganhou a faceta e o filtro `preco` (faixas de `_base/facetas-fixas.json`, valor "min-max"; sem máximo, "550-99999", como o protótipo), com teste em `server/utils/mock-catalogo.spec.ts`.

### [x] T-0807 · `HttpProdutoRepository.porIds` busca os produtos da comparação — 2026-12-01

- **Requisito:** REQ-08-17
- **Camada:** adaptador
- **Teste primeiro:** `layers/catalogo/adapters/http/http-produto-repository.spec.ts` (com `ClienteHttp` falso)
  - `porIds(['3084','3026','4223'])` faz `GET /produtos/comparar?ids=3084,3026,4223`, com vírgula e sem repetir o parâmetro
  - `produtos-comparar.json` vira 3 `Produto`, na ordem recebida
  - resposta com 2 itens para 3 códigos pedidos é aceita (código inexistente é omitido)
  - 422 vira `ErroDeValidacao`
  - resposta fora do contrato vira `ErroDeContrato`; falha de rede, `ErroDeRede`
- **Pronto quando:** `ProdutosParaCompararSchema` reaproveita o `ProdutoSchema`; a porta está completa.
- **Arquivos:** `layers/catalogo/adapters/http/produtos-para-comparar.schema.ts`, `http-produto-repository.ts`, `http-produto-repository.spec.ts`
- **Fora do escopo:** o seletor (usa `listar`, que já existe).
- **Depende de:** T-0805, T-0409
- **Decisões:** `ids` vai num parâmetro só, `ids=3084,3026,4223` (a URL de verdade codifica a vírgula como `%2C`, o que decodifica igual; o teste confere com o `ClienteHttp` real e um `fetch` falso). 422 sai como `ErroDeValidacao`; 404 inesperado, `ErroDeContrato`; produto que o domínio recusa (HTML fora da lista branca), `ErroDeContrato`.

### [x] T-0808 · A escolha é guardada na sessão do navegador — 2026-12-01

- **Requisito:** REQ-08-02
- **Camada:** adaptador
- **Teste primeiro:** `layers/catalogo/adapters/sessao/comparacao-session-store.spec.ts`
  - `gravar(['3084','4223'])` e `ler()` devolvem os mesmos códigos, na ordem
  - `ler()` sem nada gravado devolve lista vazia
  - conteúdo corrompido (texto que não é lista) devolve lista vazia, sem lançar
  - no servidor (sem `sessionStorage`), `ler()` devolve lista vazia e `gravar` não faz nada
  - `sessionStorage` bloqueado (lança ao acessar) não derruba: devolve lista vazia
  - só códigos de produto são gravados, sob a chave `ts-comparar`; nada vai para `localStorage`
- **Pronto quando:** implementa a porta `ComparacaoStore` do domínio (`ler`, `gravar`).
- **Arquivos:** `layers/catalogo/domain/portas.ts`, `layers/catalogo/adapters/sessao/comparacao-session-store.ts`, `comparacao-session-store.spec.ts`
- **Fora do escopo:** sincronia com a URL (T-0810).
- **Depende de:** T-0801
- **Decisões:** O adaptador fica em `adapters/sessao/` e recebe o armazenamento por parâmetro só para teste (a aplicação usa o `sessionStorage` do navegador, lido na hora). Grava a lista JSON de códigos sob `ts-comparar` (a chave do protótipo). Cheio ou bloqueado ao gravar, não lança.

### [x] T-0809 · O mock de `/produtos/comparar` devolve os produtos na ordem pedida — 2026-12-01

- **Requisito:** REQ-08-17
- **Camada:** mock
- **Teste primeiro:** `server/api/mock/produtos/comparar.get.spec.ts`
  - `?ids=3084,3026,4223` devolve os 3 produtos completos, nessa ordem
  - `?ids=4223,3084` devolve na ordem 4223, 3084
  - `?ids=3084,9999,4223` omite o 9999 e devolve 2
  - `?ids=3084` e 5 códigos devolvem 422 em `problem+json`
  - `/produtos/comparar` não é confundido com `/produtos/{id}`
  - a resposta valida no `ProdutosParaCompararSchema`
- **Pronto quando:** a rota lê `mocks/fixtures/_base/produtos.json`; `?_falha` e `?_atraso` funcionam.
- **Arquivos:** `server/api/mock/produtos/comparar.get.ts`, `comparar.get.spec.ts`, `server/utils/mock-catalogo.ts`
- **Fora do escopo:** `/produtos` com `medida`, `marca`, `preco` e `porPagina=48` (já é da T-0311; ver Pendências).
- **Depende de:** T-0008, T-0413, T-0807
- **Decisões:** O mock procura cada código com `encontrarProduto` (o mesmo de `/produtos/{id}`): o 4360 vem sem estoque, como na página de produto, o que permite ver o Comparar com pneu sem estoque. Códigos repetidos contam uma vez (`3084,3084` é 422). "Não confundir com `/produtos/{id}`": o teste confere que a rota é um arquivo fixo ao lado de `[id].get.ts` e que o roteador do h3 prefere o segmento fixo; o e2e confere de ponta a ponta.

### [x] T-0810 · `useComparacao` mantém escolha, URL, sessão e tabela em sincronia — 2026-12-01

- **Requisito:** REQ-08-02, REQ-08-04, REQ-08-05, REQ-08-14, REQ-08-17
- **Camada:** ui
- **Teste primeiro:** `layers/catalogo/ui/composables/use-comparacao.spec.ts` (ambiente Nuxt, casos de uso e `ComparacaoStore` falsos)
  - com `?p=3084,3026` na URL, a escolha é essa, e ela é gravada na sessão
  - sem `?p` e com 3084 e 4223 na sessão, a escolha vem da sessão e a URL ganha `?p=3084,4223` com `router.replace`
  - `alternar('4223')` marca; de novo, desmarca; com 4 escolhidos, marcar um quinto não muda nada e `estaCheia` é verdadeiro
  - `limpar()` esvazia a escolha, a sessão e o `?p`
  - com 2 ou mais, chama `compararProdutos` e expõe `produtos`, `linhas`, `melhores`, `iguais`, `avisoDeMedidas` e `resumo`; com menos de 2, não chama
  - com 1 escolhido, busca esse produto (`obterProduto`) para o nome da etiqueta e a medida inicial do seletor
  - código que volta em `naoEncontrados` sai da escolha e da URL
  - expõe `estado` da tabela (`carregando`, `sucesso`, `vazio`, `erro`), mantém a tabela anterior enquanto atualiza e tem `tentarDeNovo()`
- **Pronto quando:** a store Pinia `useSelecaoComparacao` guarda **só os códigos** (ADR 0007); a sessão é lida depois de montar no cliente (sem divergência de hidratação); `app/plugins/10.catalogo.ts` liga `compararProdutos`, `listarCandidatos` e o `ComparacaoSessionStore`.
- **Arquivos:** `layers/catalogo/ui/stores/selecao-comparacao.ts`, `layers/catalogo/ui/composables/use-comparacao.ts`, `use-comparacao.spec.ts`, `use-catalogo.ts`, `app/plugins/10.catalogo.ts`, `layers/catalogo/index.ts`
- **Fora do escopo:** componentes.
- **Depende de:** T-0803, T-0804, T-0806, T-0807, T-0808, T-0312, T-0416
- **Decisões:** `compararProdutos` e `listarCandidatos` saem de `useCatalogo()` (pela mesma porta injetada); o plugin `10.catalogo.ts` só ganhou `SIMBOLO_COMPARACAO_STORE`. A busca usa chave fixa (`comparar`) com `watch` na escolha: a tabela anterior fica no `data` enquanto a nova chega. Na hidratação, a escolha vem do payload do Pinia (já sem os códigos inexistentes, tirados no servidor); fora dela, da URL. A sessão é lida só depois da hidratação (`app:suspense:resolve`): durante ela, o `useAsyncData` devolve o que veio do servidor e não buscaria a tabela (achado no e2e de CA-08-09). Nenhum `await` no meio do composable (os ganchos perderiam o componente): as duas buscas são esperadas juntas no fim. A medida sugerida ao seletor fica em `useState` (igual no servidor e no navegador) e vale até o cliente mexer em algum filtro. `ProdutoResumo` ganhou `marca` e `medida` opcionais (o mapper sempre os traz) para o item do seletor. Nos testes, cada componente é desmontado ao fim (senão o `useAsyncData('comparar')` do teste anterior responde pela chave).

### [x] T-0811 · `SeletorDeComparacao` filtra, marca e mostra os escolhidos — 2026-12-01

- **Requisito:** REQ-08-03, REQ-08-04, REQ-08-05
- **Camada:** ui
- **Teste primeiro:** `layers/catalogo/ui/components/SeletorDeComparacao.spec.ts`
  - há o H2 "1. Escolha os pneus" e três `select` com `label`: Medida, Marca e Preço à vista, com "Todas as medidas", "Todas as marcas" e "Qualquer preço"
  - mudar um filtro emite `filtrar` com os três valores
  - cada item mostra a foto (64×57, `alt` vazio), "Hankook · 225/45 R17", o nome sem "Pneu " e "R$ 502,55 à vista · nota 4,9"
  - o item escolhido vem marcado; marcar ou desmarcar emite `alternar` com o código
  - com 4 escolhidos, as caixas dos outros ficam com `disabled`, e as dos escolhidos, não
  - mostra "3 de 4 escolhidos" em `role="status"` e uma etiqueta por escolhido, com o botão "×" e `aria-label` "Remover {nome} da comparação"
  - "Limpar a escolha" emite `limpar`
  - sem itens, mostra "Nenhum pneu com esses filtros. Mude a medida, a marca ou o preço."; em erro, a mensagem com "Tentar de novo"
- **Pronto quando:** componente sem busca própria; usa as classes `ts-seletor*`; cada `label` de item tem pelo menos 44 px.
- **Arquivos:** `layers/catalogo/ui/components/SeletorDeComparacao.vue`, `SeletorDeComparacao.spec.ts`
- **Fora do escopo:** busca por texto no seletor.
- **Depende de:** T-0801, T-0303
- **Decisões:** O `role="status"` fica num `span` com "N de 4 escolhidos" (sem o botão "Limpar a escolha" dentro). Item sem preço diz "Sem estoque". Carregando: 6 esqueletos de item.

### [x] T-0812 · `TabelaComparativa` mostra os pneus lado a lado, com realce e "Só as diferenças" — 2026-12-01

- **Requisito:** REQ-08-06, REQ-08-07, REQ-08-08, REQ-08-09, REQ-08-11, REQ-08-12
- **Camada:** ui
- **Teste primeiro:** `layers/catalogo/ui/components/TabelaComparativa.spec.ts`
  - a tabela tem `caption`, um `th scope="col"` por pneu (foto, marca, nome com link para `rotas.produto` e "Remover") e um `th scope="row"` por linha
  - "Remover" emite `remover` com o código e tem `aria-label` com o nome do pneu
  - a célula de melhor valor leva a classe de realce e o texto "melhor valor" para leitor de tela; a legenda "Melhor valor da linha" aparece
  - com a chave "Só as diferenças" ligada, as linhas iguais não são renderizadas; a etiqueta do INMETRO e as ações continuam
  - a etiqueta do INMETRO é uma imagem com `alt` "Etiqueta do INMETRO do {nome}", `width`, `height` e `loading="lazy"`, dentro de um link para `#inmetro` do produto; sem etiqueta, "—"
  - cada coluna termina com "Ver produto" (link) e "Comprar" (emite `comprar` com o código, `aria-label` com o nome)
  - pneu sem estoque: sem Comprar, com "Avise-me" levando ao produto
  - o bloco que rola é focável e tem rótulo
- **Pronto quando:** usa as classes `ts-comp*` e `ts-comparar__rolagem`; recebe linhas, melhores e iguais por `props` (não calcula nada).
- **Arquivos:** `layers/catalogo/ui/components/TabelaComparativa.vue`, `TabelaComparativa.spec.ts`
- **Fora do escopo:** adicionar ao carrinho (a página liga, T-0814).
- **Depende de:** T-0803, T-0105
- **Decisões:** O componente traz também as ferramentas (H2 "2. Compare", "Só as diferenças" e a legenda): a chave é estado dele. O bloco que rola é `role="region"` com `aria-labelledby` no H2 e `tabindex="0"`; com `atualizando`, `aria-busy` (esmaecido pelo CSS). "Avise-me" é link de contorno para a página do produto, onde está o formulário.

### [x] T-0813 · `ResumoComparacao` é o acordeão "Para decidir" — 2026-12-01

- **Requisito:** REQ-08-13
- **Camada:** ui
- **Teste primeiro:** `layers/catalogo/ui/components/ResumoComparacao.spec.ts`
  - há o H2 "Para decidir" e duas perguntas em H3, cada uma com um botão: "Qual escolher?" e "Como ler esta tabela"
  - "Qual escolher?" lista "Menor preço:", "Melhor avaliado:" e "Maior índice de carga:", com o nome do pneu e o valor
  - mostra a nota "Resumo ilustrativo, calculado só sobre os pneus escolhidos."
  - "Como ler esta tabela" explica o realce, o treadwear, a tração, a temperatura e os índices mínimos do manual
  - os dois itens abrem e fecham pelo teclado, com `aria-expanded`
  - com o resumo vazio, o componente não é renderizado
- **Pronto quando:** usa o `Acordeao` de `shared/ui`; o texto de "Como ler esta tabela" é fixo do componente.
- **Arquivos:** `layers/catalogo/ui/components/ResumoComparacao.vue`, `ResumoComparacao.spec.ts`
- **Fora do escopo:** regra editorial (dúvida D5).
- **Depende de:** T-0804, T-0109
- **Decisões:** O `Acordeao` de shared/ui ganhou um encaixe opcional `resposta` (recebe o `item`), porque a resposta do "Qual escolher?" tem nomes vindos da API e classes do protótipo, que o `HtmlSeguro` não aceita; sem o encaixe, o componente renderiza igual a antes (teste novo em `Acordeao.spec.ts`). A nota ficou só "Resumo ilustrativo, calculado só sobre os pneus escolhidos.": a frase seguinte do protótipo ("Os critérios são uma proposta para o cliente validar") é recado interno. O primeiro item abre sozinho, como em todo `Acordeao`.

### [x] T-0814 · A página Comparar monta seletor, tabela e "Para decidir" — 2026-12-01

- **Requisito:** REQ-08-02, REQ-08-10, REQ-08-12, REQ-08-14, REQ-08-16, REQ-08-17
- **Camada:** ui
- **Teste primeiro:** `tests/e2e/comparar.spec.ts` (computador), contra o mock
  - CA-08-01 (HTML do servidor, JavaScript desligado), CA-08-02 e CA-08-03
  - CA-08-04, CA-08-05, CA-08-06 e CA-08-07
  - CA-08-08 (aviso de medidas diferentes) e CA-08-09 (a escolha volta da sessão)
  - CA-08-11: "Qual escolher?" com os três destaques e o acordeão centralizado
  - `?p=3084,9999,4223` mostra 2 colunas e corrige a URL para `?p=3084,4223`
  - com `?_falha=500` em `/produtos/comparar`, o seletor continua usável e a tabela mostra "Tentar de novo"
  - Comprar em uma coluna adiciona 1 unidade daquele pneu e abre o minicart
  - a página tem migalhas, o lugar do filtro compacto, `<title>` "Comparar pneus | TireShop", canônica `/comparar` e `noindex` quando há `?p`; não tem banner nem faixa de avaliações
- **Pronto quando:** `app/pages/comparar.vue` usa `useComparacao`; carrega `comparar.css` só nesta página; os metadados vêm de uma função pura em `application/metadados-do-comparar.ts`, com teste ao lado.
- **Arquivos:** `app/pages/comparar.vue`, `layers/catalogo/application/metadados-do-comparar.ts`, `metadados-do-comparar.spec.ts`, `tests/e2e/comparar.spec.ts`
- **Fora do escopo:** celular e entradas (T-0815).
- **Depende de:** T-0809, T-0810, T-0811, T-0812, T-0813, T-0113, T-0116, T-0106, T-0205, módulo 05 (FiltroPneus, variante compacta), módulo 06 (useCarrinho)
- **Decisões:** `comparar.css` ganhou, fora do protótipo: o esmaecido da tabela ao atualizar, o respiro do erro, `position: relative` no bloco que rola (os textos só para leitor de tela das colunas fora da tela escapavam da rolagem e criavam rolagem horizontal no celular) e `min-height` de 44 px no nome de cada coluna (era alvo de 18 px no computador). CA-08-05, terceiro passo: as contagens das facetas não deixam montar pelos `select` uma combinação sem pneu, então o e2e devolve a resposta do mock sem itens (`page.route`). A falha da tabela é provocada reescrevendo a chamada do navegador para `?_falha=500` (a do servidor não passa pelo `page.route`). "Voltar à listagem de pneus" fica verde, como no protótipo (seguir).

### [x] T-0815 · O Comparar passa nos invariantes, no celular e nas entradas — 2026-12-01

- **Requisito:** REQ-08-06, REQ-08-13, REQ-08-15
- **Camada:** e2e
- **Teste primeiro:** `tests/e2e/comparar-invariantes.spec.ts` (projetos `computador` 1440 e `celular` 390)
  - `conferirInvariantes(page)` passa com 3 pneus, com 1 pneu (estado de menos de 2) e sem nenhum
  - regras de `_comparar` do `verify.py`: de 2 a 4 colunas; primeira coluna com `position: sticky`; ao menos um melhor valor realçado; etiqueta do INMETRO presente; 3 filtros; a lista abre com 2 pneus ou mais; etiquetas batem com as colunas
  - em 390: CA-08-10 (só a tabela rola, a primeira coluna fica parada, botões com 44 px, sem rolagem horizontal da página)
  - em 1440: acordeão "Para decidir" com desvio de centro de até 2 px
  - CA-08-12: nenhum card da listagem `/c/pneus-para-carros` tem caixa "Comparar", e não existe bandeja
  - na página do 3084, "Comparar com outros pneus" abre `/comparar?p=3084` com o pneu marcado; no rodapé, "Comparar pneus" abre `/comparar`
  - fluxo completo no celular: produto 3084 → Comparar → marcar o Firestone → ligar "Só as diferenças" → Comprar o Firestone
- **Pronto quando:** o arquivo roda nos dois projetos do Playwright; regressão visual de `/comparar?p=3084,3026,4223` dentro da tolerância.
- **Arquivos:** `tests/e2e/comparar-invariantes.spec.ts`
- **Fora do escopo:** —
- **Depende de:** T-0814, T-0425, T-0316, T-0010
- **Decisões:** Regressão visual não foi feita, como na T-0431: o projeto não tem captura de referência (`toHaveScreenshot`) nem imagem igual no CI e no contêiner local (Pendências do módulo 04). `_invariantes.ts` ganhou a exceção `.ts-comparar__dif input` (mesmo caso de `.ts-filtros__opcao input`: o alvo é o `label` de 44 px). Antes dos invariantes, o teste rola o bloco da tabela até o fim e a página aos poucos, para as imagens `lazy` carregarem.

---

## Pendências

- [cliente D5] **D5 do PRD.** Linhas finais da tabela, INMETRO em notas de A a G e a regra do "Qual escolher". Hoje as linhas seguem a ficha do site e o resumo é ilustrativo.
- [cliente D5] **Máximo de 4 e medidas diferentes.** O protótipo aceita medidas diferentes, com aviso. Pergunta 4 da seção 8 do `09-paginas-internas.md`, ainda sem resposta do cliente.
- [task T-1408] **12 × 48 por página.** `catalogo.md` diz que `listarProdutos` nunca pede mais de 12, e `endpoints/catalogo.md` manda o seletor pedir `porPagina=48`. Resolvemos com um caso de uso próprio (`listarCandidatos`, T-0806). Com mais de 48 pneus numa medida, o seletor precisa de "ver mais" ou de busca.
- [task T-0806] ~~**Mock de `/produtos` com `porPagina=48`.**~~ Resolvida na T-0806: o mock já respeitava `porPagina`; o caso (`?medida=225/45 R17&porPagina=48` devolve 6) e a faceta `preco` entraram em `server/utils/mock-catalogo.spec.ts`.
- [cliente D5] **Linha "Frete e prazo".** O protótipo mostrava "Chega em 3 a 5 dias úteis (simulação por CEP)" em todas as colunas. Aqui a linha é só "Frete" (regra de frete grátis do produto): o prazo depende de CEP e é do contexto Entrega.
- [encerrada: decisão registrada] **Comparação padrão.** O protótipo abria com 3084, 3026 e 4223 quando não havia escolha. Na aplicação, sem `?p` e sem sessão, a página abre vazia, com o seletor em "Todas as medidas".
- [cliente D12] **Texto do estado vazio.** O protótipo dizia 'ou use "Comparar" nos pneus da listagem', o que contradiz o pedido de 23/11 (não há caixa nos cards). O texto ficou só "Marque os pneus na lista acima."; confirmar com o cliente.
- [cliente D5] **Texto do cabeçalho.** "Compare de 2 a 4 pneus da mesma medida" convive com o aviso de medidas diferentes. Rever junto com a pergunta 4.
- [cliente D10] **`noindex` com `?p`.** Premissa nossa; validar com a liveSEO.
- [cliente D5] **Sem estoque no Comparar.** O protótipo não previa. Premissa: preço "—", fora do melhor preço e "Avise-me" no lugar do Comprar.
- [cliente D11] **Campos próprios para treadwear, tração, temperatura e construção.** Hoje lidos de `ficha` pelo rótulo, o que quebra se o rótulo mudar. `endpoints/catalogo.md` já oferece campos próprios: vale aceitar.
- [cliente D11] **Valor da faceta `marca`: slug ou nome?** O mock devolve o slug (`hankook`); o exemplo `docs/api/examples/produtos-lista-medida-225-45-r17.json` traz o nome (`Hankook`). O frontend só repassa o `valor` que recebe, então funciona com os dois; vale o backend dizer qual é o certo.
- [cliente D11] **Faixa de preço sem máximo.** O contrato diz "min-max" em reais; não diz como é a faixa aberta ("Acima de R$ 550"). O mock usa "550-99999", como o protótipo. Confirmar com o backend.
- [encerrada: comportamento coberto no e2e da T-0814] **Combinação de filtros sem pneu no seletor.** Com as contagens das facetas, os `select` só oferecem opções que têm pneu, e a mensagem "Nenhum pneu com esses filtros…" só aparece se a API responder vazio. O e2e simula essa resposta (T-0814).
- [encerrada: decisão registrada] **Medida sugerida ao seletor.** Fica a do primeiro pneu escolhido até o cliente mexer num filtro, e vale para a sessão do app (`useState`): ao voltar ao Comparar sem recarregar, a sugestão anterior continua.
- [encerrada: limitação aceita e registrada; revisitar se a medição com a API real apontar] **HTML do servidor.** Com `?p`, a página espera a comparação e, depois, a lista do seletor (que depende da medida do primeiro pneu): duas chamadas em sequência antes de responder. Se pesar, a lista pode passar a vir só no navegador (com os 6 esqueletos).
- [task T-1418] **CSS fora do protótipo (T-0814).** `comparar.css` ganhou quatro regras (esmaecido ao atualizar, respiro do erro, `position: relative` no bloco que rola e 44 px no nome de cada coluna). Vale o design conferir.
- [encerrada: só um aviso nos testes, sem efeito no resultado] **Aviso do Pinia nos testes.** Os testes de `useComparacao` instalam um Pinia por montagem (como os do carrinho), e o Vue avisa "App already provides property with key Symbol(pinia)". Não afeta o resultado.
- [task T-1310] **Regressão visual (T-0815).** Não feita, pelo mesmo motivo da T-0431 (módulo 04).
