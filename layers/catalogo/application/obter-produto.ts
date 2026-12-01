import { falha, type Result } from '#layers/shared'
import type { ErroDeCatalogo, ProdutoRepository } from '../domain/portas'
import type { Produto, ProdutoNaoEncontrado } from '../domain/produto'

// T-0403 · REQ-04-01, REQ-04-24 (docs/domain/catalogo.md): um código vazio nem chega à porta —
// vira `ProdutoNaoEncontrado` direto (a página responde 404 do mesmo jeito). O código vai sem os
// espaços das pontas; erro da porta sai como está, sem lançar.
export function criarObterProduto(
  produtos: ProdutoRepository,
): (id: string) => Promise<Result<Produto, ProdutoNaoEncontrado | ErroDeCatalogo>> {
  return async (id) => {
    const codigo = id.trim()
    if (!codigo) return falha({ tipo: 'ProdutoNaoEncontrado', id })
    return produtos.obter(codigo)
  }
}
