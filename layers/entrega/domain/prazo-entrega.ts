import { falha, ok, type Result } from '#layers/shared'

// T-0406 · REQ-04-09 (docs/domain/entrega.md): o prazo vem pronto da API — o front só confere a
// coerência (mínimo ≤ máximo, nada negativo) e monta a frase. Nunca calcula prazo (A8).
export type PrazoInvalido = {
  readonly tipo: 'PrazoInvalido'
  readonly motivo: string
}

function diasUteis(dias: number): string {
  return dias === 1 ? '1 dia útil' : `${dias} dias úteis`
}

export class PrazoEntrega {
  private constructor(
    readonly minimoDiasUteis: number,
    readonly maximoDiasUteis: number,
  ) {}

  static de(minimo: number, maximo: number): Result<PrazoEntrega, PrazoInvalido> {
    if (!Number.isInteger(minimo) || !Number.isInteger(maximo) || minimo < 0 || maximo < 0) {
      return falha({ tipo: 'PrazoInvalido', motivo: `dias inválidos: ${minimo} a ${maximo}` })
    }
    if (minimo > maximo) {
      return falha({
        tipo: 'PrazoInvalido',
        motivo: `mínimo maior que o máximo: ${minimo} > ${maximo}`,
      })
    }
    return ok(new PrazoEntrega(minimo, maximo))
  }

  /** "Chega em 2 a 4 dias úteis"; com mínimo igual ao máximo, "Chega em 3 dias úteis". */
  texto(): string {
    if (this.minimoDiasUteis === this.maximoDiasUteis) {
      return `Chega em ${diasUteis(this.minimoDiasUteis)}`
    }
    return `Chega em ${this.minimoDiasUteis} a ${diasUteis(this.maximoDiasUteis)}`
  }
}
