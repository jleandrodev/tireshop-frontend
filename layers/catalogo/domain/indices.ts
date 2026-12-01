import { falha, ok, type Result } from '#layers/shared'

// T-0401 · REQ-04-04 (docs/domain/catalogo.md): os dois índices gravados no pneu. O código é o
// que aparece no flanco ("91", "V"); o número é o limite que ele representa.
export type IndiceInvalido = {
  readonly tipo: 'IndiceInvalido'
  readonly motivo: string
}

export class IndiceCarga {
  private constructor(
    readonly codigo: string,
    readonly kg: number,
  ) {}

  static de(dados: { codigo: string; kg: number }): Result<IndiceCarga, IndiceInvalido> {
    if (!(dados.kg > 0)) {
      return falha({ tipo: 'IndiceInvalido', motivo: `kg precisa ser positivo: ${dados.kg}` })
    }
    return ok(new IndiceCarga(dados.codigo, dados.kg))
  }
}

export class IndiceVelocidade {
  private constructor(
    readonly codigo: string,
    readonly kmh: number,
  ) {}

  static de(dados: { codigo: string; kmh: number }): Result<IndiceVelocidade, IndiceInvalido> {
    if (!(dados.kmh > 0)) {
      return falha({ tipo: 'IndiceInvalido', motivo: `km/h precisa ser positivo: ${dados.kmh}` })
    }
    return ok(new IndiceVelocidade(dados.codigo, dados.kmh))
  }
}
