import { falha, ok, type Result } from '#layers/shared'
import type { Carrinho } from '../../domain/carrinho'
import type { CarrinhoRepository, ErroDeCarrinho } from '../../domain/portas'

// T-0602 (docs/testing.md, "Portas falsas"): implementação em memória, para o caso de uso testar
// sem rede nenhuma — mesmo padrão de `ProdutoRepositoryFalso` (Catálogo, T-0306): lança se o teste
// chamar a porta sem programar o resultado antes. A porta tem quatro métodos; `chamadas` guarda
// qual foi chamado e com quê, pra provar também quando um método **não** foi chamado (ex.: produto
// sem estoque não chega a chamar `adicionar`).
export type ChamadaDeCarrinhoRepository =
  | { readonly metodo: 'obter' }
  | { readonly metodo: 'adicionar'; readonly produtoId: string; readonly quantidade: number }
  | { readonly metodo: 'alterar'; readonly produtoId: string; readonly quantidade: number }
  | { readonly metodo: 'remover'; readonly produtoId: string }

export type CarrinhoRepositoryFalso = CarrinhoRepository & {
  programarSucesso: (carrinho: Carrinho) => void
  programarFalha: (erro: ErroDeCarrinho) => void
  readonly chamadas: ChamadaDeCarrinhoRepository[]
}

export function criarCarrinhoRepositoryFalso(): CarrinhoRepositoryFalso {
  let resposta: Result<Carrinho, ErroDeCarrinho> | undefined
  const chamadas: ChamadaDeCarrinhoRepository[] = []

  function responder(): Result<Carrinho, ErroDeCarrinho> {
    if (!resposta) {
      throw new Error('CarrinhoRepositoryFalso: programe o resultado antes de chamar a porta')
    }
    return resposta
  }

  return {
    chamadas,
    programarSucesso: (carrinho) => {
      resposta = ok(carrinho)
    },
    programarFalha: (erro) => {
      resposta = falha(erro)
    },
    obter: async () => {
      chamadas.push({ metodo: 'obter' })
      return responder()
    },
    adicionar: async (produtoId, quantidade) => {
      chamadas.push({ metodo: 'adicionar', produtoId, quantidade })
      return responder()
    },
    alterar: async (produtoId, quantidade) => {
      chamadas.push({ metodo: 'alterar', produtoId, quantidade })
      return responder()
    },
    remover: async (produtoId) => {
      chamadas.push({ metodo: 'remover', produtoId })
      return responder()
    },
  }
}
