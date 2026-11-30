import { falha, type Result } from '#layers/shared'
import { validarQuantidade, type Carrinho } from '../domain/carrinho'
import type { QuantidadeInvalida } from '../domain/erros'
import type { CarrinhoRepository, ErroDeCarrinho } from '../domain/portas'

// T-0603 · REQ-06-03 (docs/domain/carrinho.md): valida localmente antes de chamar a porta — a
// regra (inteira, de 1 a 8) não depende do carrinho atual, só do valor pedido.
export async function alterarQuantidade(
  repositorio: CarrinhoRepository,
  produtoId: string,
  quantidade: number,
): Promise<Result<Carrinho, QuantidadeInvalida | ErroDeCarrinho>> {
  const erro = validarQuantidade(quantidade)
  if (erro) return falha(erro)

  return repositorio.alterar(produtoId, quantidade)
}
