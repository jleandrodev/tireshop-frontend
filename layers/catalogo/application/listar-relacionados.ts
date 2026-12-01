import { mapear, type Result } from '#layers/shared'
import type { ErroDeCatalogo, ProdutoRepository } from '../domain/portas'
import type { ProdutoResumo } from '../domain/produto-resumo'

// T-0404 · REQ-04-17 (docs/domain/catalogo.md): "Veja também" mostra no máximo 4, nunca o próprio
// produto, na ordem que a API mandou. Quais são os relacionados é regra do backend; aqui só o
// limite da tela, mesmo que a porta mande mais.
export const MAXIMO_DE_RELACIONADOS = 4

export function criarListarRelacionados(
  produtos: ProdutoRepository,
): (id: string) => Promise<Result<readonly ProdutoResumo[], ErroDeCatalogo>> {
  return async (id) => {
    const resultado = await produtos.relacionados(id)
    return mapear(resultado, (lista) =>
      lista.filter((produto) => produto.id !== id).slice(0, MAXIMO_DE_RELACIONADOS),
    )
  }
}
