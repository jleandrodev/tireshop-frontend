import { falha, ok, type Result } from '#layers/shared'
import type { CriterioDeListagem } from '../../domain/criterio-de-listagem'
import type {
  ErroDaComparacao,
  ErroDeCatalogo,
  ListaDeProdutos,
  ProdutoRepository,
} from '../../domain/portas'
import type { Produto } from '../../domain/produto'
import type { ProdutoResumo } from '../../domain/produto-resumo'

// T-0306 (docs/testing.md, "Portas falsas"): implementação em memória, para o caso de uso
// testar sem rede nenhuma. Guarda os critérios recebidos: o caso de uso precisa provar o que
// pediu à porta (ex.: nunca mais de 12 por página), não só o que a porta devolveu.
// T-0403/T-0404: ganha `obter` (produto não programado é `ProdutoNaoEncontrado`, como o 404 da
// API) e `relacionados` (lista vazia até programar), cada um com as próprias chamadas.
// T-0805: `porIds` devolve os produtos programados (`programarProduto`) cujos códigos foram
// pedidos, **na ordem em que foram programados** — não na pedida, como uma API que não garante
// ordem — e omite os que não existem, como o mock.
export type ProdutoRepositoryFalso = ProdutoRepository & {
  programarSucesso: (lista: ListaDeProdutos) => void
  programarFalha: (erro: ErroDeCatalogo) => void
  programarProduto: (produto: Produto) => void
  programarFalhaDeObter: (erro: ErroDeCatalogo) => void
  programarRelacionados: (lista: readonly ProdutoResumo[]) => void
  programarFalhaDeRelacionados: (erro: ErroDeCatalogo) => void
  programarFalhaDePorIds: (erro: ErroDaComparacao) => void
  readonly chamadas: CriterioDeListagem[]
  readonly chamadasDeObter: string[]
  readonly chamadasDeRelacionados: string[]
  readonly chamadasDePorIds: (readonly string[])[]
}

export function criarProdutoRepositoryFalso(): ProdutoRepositoryFalso {
  let resposta: Result<ListaDeProdutos, ErroDeCatalogo> | undefined
  const chamadas: CriterioDeListagem[] = []
  const produtos = new Map<string, Produto>()
  let falhaDeObter: ErroDeCatalogo | undefined
  let relacionados: Result<readonly ProdutoResumo[], ErroDeCatalogo> = ok([])
  const chamadasDeObter: string[] = []
  const chamadasDeRelacionados: string[] = []
  let falhaDePorIds: ErroDaComparacao | undefined
  const chamadasDePorIds: (readonly string[])[] = []

  return {
    chamadas,
    chamadasDeObter,
    chamadasDeRelacionados,
    chamadasDePorIds,
    programarSucesso: (lista) => {
      resposta = ok(lista)
    },
    programarFalha: (erro) => {
      resposta = falha(erro)
    },
    programarProduto: (produto) => {
      produtos.set(produto.id, produto)
    },
    programarFalhaDeObter: (erro) => {
      falhaDeObter = erro
    },
    programarRelacionados: (lista) => {
      relacionados = ok(lista)
    },
    programarFalhaDeRelacionados: (erro) => {
      relacionados = falha(erro)
    },
    programarFalhaDePorIds: (erro) => {
      falhaDePorIds = erro
    },
    listar: async (criterio) => {
      chamadas.push(criterio)
      if (!resposta) throw new Error('ProdutoRepositoryFalso: programe o resultado antes de chamar')
      return resposta
    },
    obter: async (id) => {
      chamadasDeObter.push(id)
      if (falhaDeObter) return falha(falhaDeObter)
      const produto = produtos.get(id)
      return produto ? ok(produto) : falha({ tipo: 'ProdutoNaoEncontrado', id })
    },
    relacionados: async (id) => {
      chamadasDeRelacionados.push(id)
      return relacionados
    },
    porIds: async (ids) => {
      chamadasDePorIds.push([...ids])
      if (falhaDePorIds) return falha(falhaDePorIds)
      return ok([...produtos.values()].filter((produto) => ids.includes(produto.id)))
    },
  }
}
