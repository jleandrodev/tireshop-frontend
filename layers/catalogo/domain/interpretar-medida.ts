import { falha, type Result } from '#layers/shared'
import { Medida, type MedidaInvalida } from './medida'

// T-0502 · REQ-05-11 (docs/domain/catalogo.md): lê a medida digitada no cabeçalho — qualquer
// jeito razoável de escrever ("225/45R17", "225 45 17", "2254517", "225/45ZR17"...), reutilizando
// `Medida.de` pra validar o resultado.
const MENSAGEM_INVALIDA = 'Digite a medida como está no pneu, por exemplo 225/45R17.'

const REGEX_MEDIDA = /^(\d{3})[\s/-]*(\d{2})[\s-]*Z?R?[\s-]*(\d{2}(?:[.,]\d)?)$/i

export function interpretarMedida(texto: string): Result<Medida, MedidaInvalida> {
  const match = REGEX_MEDIDA.exec(texto.trim())
  if (!match) {
    return falha({ tipo: 'MedidaInvalida', motivo: MENSAGEM_INVALIDA })
  }

  const [, larguraTexto, alturaTexto, aroTexto] = match
  const resultado = Medida.de({
    largura: Number(larguraTexto),
    altura: Number(alturaTexto),
    aro: aroTexto!.replace('.', ','),
  })
  if (!resultado.ok) {
    return falha({ tipo: 'MedidaInvalida', motivo: MENSAGEM_INVALIDA })
  }
  return resultado
}
