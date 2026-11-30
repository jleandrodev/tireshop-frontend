import type { Result } from '#layers/shared'
import type { Carrinho } from '../domain/carrinho'
import type { CarrinhoRepository, ErroDeCarrinho } from '../domain/portas'

// T-0602 · REQ-06-02, REQ-06-05 (docs/domain/carrinho.md): só repassa a porta, mesmo padrão de
// `obterCategoria` (Catálogo, T-0307).
export function obterCarrinho(
  repositorio: CarrinhoRepository,
): Promise<Result<Carrinho, ErroDeCarrinho>> {
  return repositorio.obter()
}
