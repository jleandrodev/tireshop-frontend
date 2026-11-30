import { podeComprar, type ProdutoResumo } from '#layers/catalogo'
import { falha, type Result } from '#layers/shared'
import type { Carrinho } from '../domain/carrinho'
import {
  produtoIndisponivel,
  type ProdutoIndisponivel,
  type QuantidadeInvalida,
} from '../domain/erros'
import type { CarrinhoRepository, ErroDeCarrinho } from '../domain/portas'

// T-0602 · REQ-06-02, REQ-06-05 (docs/domain/carrinho.md): confere disponibilidade antes de
// qualquer chamada à porta. Usa o próprio agregado `Carrinho` (T-0601) pra saber quanto cabe: a
// diferença entre o total antes e depois do `adicionar()` local é só o que coube do produto
// pedido (os outros itens não mudam), e só esse tanto vai pra porta — nunca passa de 8.
export async function adicionarAoCarrinho(
  repositorio: CarrinhoRepository,
  produto: ProdutoResumo,
  quantidade = 1,
): Promise<Result<Carrinho, QuantidadeInvalida | ProdutoIndisponivel | ErroDeCarrinho>> {
  if (!podeComprar(produto)) return falha(produtoIndisponivel())

  const atual = await repositorio.obter()
  if (!atual.ok) return atual

  const resultado = atual.valor.adicionar(produto, quantidade)
  if (!resultado.ok) return resultado

  const quantidadeQueCoube = resultado.valor.quantidadeTotal() - atual.valor.quantidadeTotal()
  return repositorio.adicionar(produto.id, quantidadeQueCoube)
}
