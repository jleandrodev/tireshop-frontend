import { falha, ok, type Result } from '#layers/shared'
import { valorDeLojaInvalido, type ValorDeLojaInvalido } from './erros'

// T-1201 · REQ-12-13, REQ-12-20 (docs/domain/lojas.md): o horário é texto do cliente, exibido
// como vem ("Segunda a Sexta das 08:00 às 18:00"); por isso não é estruturado (ver Pendências,
// "Horário estruturado"). Pelo menos uma linha.
export class Horario {
  readonly linhas: readonly string[]

  private constructor(linhas: readonly string[]) {
    this.linhas = Object.freeze([...linhas])
    Object.freeze(this)
  }

  static criar(linhas: readonly string[]): Result<Horario, ValorDeLojaInvalido> {
    if (linhas.length === 0) {
      return falha(valorDeLojaInvalido('o horário precisa de ao menos uma linha'))
    }
    return ok(new Horario(linhas))
  }

  /** As linhas numa só, separadas por " · " (cartão do hub). */
  emUmaLinha(): string {
    return this.linhas.join(' · ')
  }
}
