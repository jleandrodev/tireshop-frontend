import { falha, ok, type Result } from '#layers/shared'

// T-0402 · REQ-04-03 (docs/domain/catalogo.md, RT45): o giro 360° como value object — só a conta
// de qual quadro mostrar, sem DOM nem evento. Imutável: `avancar`/`recuar`/`irPara` devolvem
// outro `Giro360`. A volta é nos dois sentidos (do último ao primeiro e vice-versa).
export const MINIMO_DE_QUADROS = 12
export const MAXIMO_DE_QUADROS = 36
/** Quantos pixels de arraste andam um quadro. */
export const PIXELS_POR_QUADRO = 14

export type GiroInvalido = {
  readonly tipo: 'GiroInvalido'
  readonly motivo: string
}

export class Giro360 {
  private constructor(
    readonly quadros: readonly string[],
    readonly largura: number,
    readonly altura: number,
    readonly atual: number,
  ) {}

  static de(dados: {
    quadros: readonly string[]
    largura: number
    altura: number
  }): Result<Giro360, GiroInvalido> {
    const total = dados.quadros.length
    if (total < MINIMO_DE_QUADROS || total > MAXIMO_DE_QUADROS) {
      return falha({
        tipo: 'GiroInvalido',
        motivo: `o giro precisa de ${MINIMO_DE_QUADROS} a ${MAXIMO_DE_QUADROS} quadros: ${total}`,
      })
    }
    if (!(dados.largura > 0) || !(dados.altura > 0)) {
      return falha({ tipo: 'GiroInvalido', motivo: 'largura e altura precisam ser positivas' })
    }
    return ok(new Giro360([...dados.quadros], dados.largura, dados.altura, 0))
  }

  get total(): number {
    return this.quadros.length
  }

  get quadroAtual(): string {
    return this.quadros[this.atual]!
  }

  /** Normaliza qualquer índice (negativo ou além do fim) para dentro do giro. */
  private normalizar(indice: number): number {
    return ((indice % this.total) + this.total) % this.total
  }

  irPara(indice: number): Giro360 {
    return new Giro360(this.quadros, this.largura, this.altura, this.normalizar(indice))
  }

  avancar(): Giro360 {
    return this.irPara(this.atual + 1)
  }

  recuar(): Giro360 {
    return this.irPara(this.atual - 1)
  }

  /** O quadro depois de arrastar `deslocamentoPx` a partir do quadro `inicio` (negativo: para a
   *  esquerda). Só passos inteiros contam: 20 px anda 1 quadro, como 14 px. */
  quadroPorArraste(inicio: number, deslocamentoPx: number): number {
    return this.normalizar(inicio + Math.trunc(deslocamentoPx / PIXELS_POR_QUADRO))
  }
}
