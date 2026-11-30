import type { Result } from '#layers/shared'
import type { Carrinho } from '../domain/carrinho'
import type { CarrinhoRepository, ErroDeCarrinho } from '../domain/portas'

// T-0603 · REQ-06-03 (docs/domain/carrinho.md): só repassa a porta, mesmo padrão de
// `obterCarrinho` (T-0602).
export function removerDoCarrinho(
  repositorio: CarrinhoRepository,
  produtoId: string,
): Promise<Result<Carrinho, ErroDeCarrinho>> {
  return repositorio.remover(produtoId)
}
