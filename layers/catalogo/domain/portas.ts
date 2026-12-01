import type { ErroDeContrato, ErroDeRede, ErroDeValidacao, Result, Slug } from '#layers/shared'
import type { Categoria } from './categoria'
import type { CriterioDeListagem, Ordenacao } from './criterio-de-listagem'
import type { Faceta } from './faceta'
import type { OpcoesDeMedida } from './opcoes-de-medida'
import type { FiltroDeVeiculo, OpcoesDeVeiculo } from './opcoes-de-veiculo'
import type { Produto, ProdutoNaoEncontrado } from './produto'
import type { ProdutoResumo } from './produto-resumo'

// T-0306/T-0307 · REQ-03-02, REQ-03-06 (docs/domain/catalogo.md): as portas de saída do
// contexto. `ProdutoRepository.obter`/`relacionados`/`porIds` entram quando a task que precisar
// deles chegar (módulos 04 e 08) — mesmo padrão de `ErroDeConteudo` na T-0201: a porta cresce
// com quem a usa.
export type ErroDeCatalogo = ErroDeRede | ErroDeContrato

export type Paginacao = {
  readonly pagina: number
  readonly porPagina: number
  readonly total: number
  readonly totalPaginas: number
}

// `OpcaoDeOrdenacao` (não `Ordenacao` solta): a API devolve rótulo pronto pro seletor de ordem
// (docs/api/openapi.yaml, ListaDeProdutos.ordenacoes) — achado na T-0309, lendo o contrato de
// verdade; ajustado aqui porque é o mesmo campo que a T-0306 só supôs sem checar.
export type OpcaoDeOrdenacao = {
  readonly valor: Ordenacao
  readonly rotulo: string
}

export type ListaDeProdutos = {
  readonly itens: readonly ProdutoResumo[]
  readonly paginacao: Paginacao
  readonly facetas: readonly Faceta[]
  readonly ordenacoes: readonly OpcaoDeOrdenacao[]
}

// T-0805/T-0807 · REQ-08-17: `GET /produtos/comparar` responde 422 fora de 2 a 4 códigos — o caso
// de uso nunca deixa chegar lá, mas a porta diz o que a API pode devolver.
export type ErroDaComparacao = ErroDeCatalogo | ErroDeValidacao

// T-0403/T-0404 · REQ-04-17, REQ-04-24: `obter` e `relacionados` entram com a página de produto;
// `porIds` (T-0805), com o Comparar: devolve os que existem, na ordem que a API mandar (código
// inexistente é omitido, não é erro).
export type ProdutoRepository = {
  listar: (criterio: CriterioDeListagem) => Promise<Result<ListaDeProdutos, ErroDeCatalogo>>
  obter: (id: string) => Promise<Result<Produto, ProdutoNaoEncontrado | ErroDeCatalogo>>
  relacionados: (id: string) => Promise<Result<readonly ProdutoResumo[], ErroDeCatalogo>>
  porIds: (ids: readonly string[]) => Promise<Result<readonly Produto[], ErroDaComparacao>>
}

export type CategoriaNaoEncontrada = {
  readonly tipo: 'CategoriaNaoEncontrada'
  readonly slug: string
}

export type CategoriaRepository = {
  obter: (slug: Slug) => Promise<Result<Categoria, CategoriaNaoEncontrada | ErroDeCatalogo>>
}

// T-0503 · REQ-05-05, REQ-05-13 (contrato em proposta, na parte de veículos): a busca por pneu.
export type BuscaPneuGateway = {
  obterOpcoesDeMedida: () => Promise<Result<OpcoesDeMedida, ErroDeCatalogo>>
  obterVeiculos: (filtro?: FiltroDeVeiculo) => Promise<Result<OpcoesDeVeiculo, ErroDeCatalogo>>
}

// T-0808 · REQ-08-02 (ADR 0007): a escolha do Comparar sobrevive à navegação na sessão do
// navegador. Só códigos de produto; nada pessoal. Síncrona e sem erro: armazenamento ausente ou
// bloqueado vale como vazio.
export type ComparacaoStore = {
  ler: () => readonly string[]
  gravar: (ids: readonly string[]) => void
}
