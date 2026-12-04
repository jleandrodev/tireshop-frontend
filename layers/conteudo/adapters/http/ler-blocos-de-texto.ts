import { erroDeContrato, falha, type ErroDeContrato, type Result } from '#layers/shared'
import type { BlocoDeTexto } from '../../domain/bloco-de-texto'
import { BlocoDeTextoSchema, type BlocoDeTextoDTO } from './bloco-de-texto.schema'
import { paraBlocos } from './politica.mapper'

// T-1610 · REQ-16-03 (docs/domain/context-map.md): o Conteúdo publica a leitura pronta dos blocos
// para quem recebe corpo editorial em outro recurso (Blog), sem expor o DTO.
export function lerBlocosDeTexto(
  endpoint: string,
  dados: readonly unknown[],
  prefixo: string,
): Result<BlocoDeTexto[], ErroDeContrato> {
  const validados: BlocoDeTextoDTO[] = []
  for (const [indice, dado] of dados.entries()) {
    const validado = BlocoDeTextoSchema.safeParse(dado)
    if (!validado.success) {
      const primeiro = validado.error.issues[0]
      return falha(
        erroDeContrato(
          endpoint,
          [prefixo, indice, ...(primeiro?.path.map(String) ?? [])].join('.'),
          primeiro?.message ?? 'bloco fora do contrato',
        ),
      )
    }
    validados.push(validado.data)
  }
  return paraBlocos(endpoint, validados, prefixo)
}
