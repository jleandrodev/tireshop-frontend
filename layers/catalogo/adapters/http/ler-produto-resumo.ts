import { erroDeContrato, falha, type ErroDeContrato, type Result } from '#layers/shared'
import type { ProdutoResumo } from '../../domain/produto-resumo'
import { paraProdutoResumo } from './produto-resumo.mapper'
import { ProdutoResumoSchema } from './produto-resumo.schema'

const ENDPOINT = 'GET /produtos'

// T-0604 · REQ-06-04 (docs/domain/context-map.md): o Catálogo publica a leitura pronta de um
// `ProdutoResumo` pra quem recebe produto embutido em outro recurso (Carrinho) sem expor o DTO —
// mesmo schema e mapper que `/produtos` já usa, não duplica a validação.
export function lerProdutoResumo(dado: unknown): Result<ProdutoResumo, ErroDeContrato> {
  const validado = ProdutoResumoSchema.safeParse(dado)
  if (!validado.success) {
    const primeiro = validado.error.issues[0]
    return falha(
      erroDeContrato(
        ENDPOINT,
        primeiro?.path.join('.') ?? '',
        primeiro?.message ?? 'resposta fora do contrato',
      ),
    )
  }
  return paraProdutoResumo(validado.data)
}
