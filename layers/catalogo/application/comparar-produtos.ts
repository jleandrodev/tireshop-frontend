import { falha, ok, type Result } from '#layers/shared'
import { Comparacao, MINIMO_DA_COMPARACAO, type ComparacaoInsuficiente } from '../domain/comparacao'
import type { ErroDaComparacao, ProdutoRepository } from '../domain/portas'
import type { Produto } from '../domain/produto'

// T-0805 · REQ-08-01, REQ-08-17 (docs/domain/catalogo.md, `compararProdutos`): busca os produtos
// da comparação pela porta e os devolve na ordem pedida, seja qual for a ordem da resposta. Os
// códigos passam por `Comparacao.de` (sem repetidos, nunca mais de 4); com menos de 2, nem chama a
// porta. O código que a porta não devolve vai para `naoEncontrados` (a tela o tira da escolha e da
// URL). Se sobrar só 1, ainda é sucesso: a tela mostra o estado de menos de 2.
export type ProdutosComparados = {
  readonly produtos: readonly Produto[]
  readonly naoEncontrados: readonly string[]
}

export type CompararProdutos = (
  ids: readonly string[],
) => Promise<Result<ProdutosComparados, ComparacaoInsuficiente | ErroDaComparacao>>

export function criarCompararProdutos(produtos: ProdutoRepository): CompararProdutos {
  return async (ids) => {
    const pedidos = Comparacao.de(ids).ids
    if (pedidos.length < MINIMO_DA_COMPARACAO) {
      return falha({ tipo: 'ComparacaoInsuficiente', minimo: MINIMO_DA_COMPARACAO })
    }

    const resultado = await produtos.porIds(pedidos)
    if (!resultado.ok) return resultado

    const porId = new Map(resultado.valor.map((produto) => [produto.id, produto]))
    const encontrados: Produto[] = []
    const naoEncontrados: string[] = []
    for (const id of pedidos) {
      const produto = porId.get(id)
      if (produto) encontrados.push(produto)
      else naoEncontrados.push(id)
    }

    return ok({ produtos: encontrados, naoEncontrados })
  }
}
