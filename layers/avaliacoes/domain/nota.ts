import { falha, ok, type Result } from '#layers/shared'

// T-0701 · REQ-07-01 (docs/domain/avaliacoes.md): a nota vai de 1 a 5, com uma casa decimal (a
// média chega como 4,86 e a tela mostra 4,9). Imutável. As estrelas cheias saem por
// arredondamento (4,5 dá 5); o desenho das estrelas é da tela.
export const NOTA_MINIMA = 1
export const NOTA_MAXIMA = 5

export type NotaInvalida = {
  readonly tipo: 'NotaInvalida'
  readonly motivo: string
}

export class Nota {
  private constructor(readonly valor: number) {
    Object.freeze(this)
  }

  static criar(valor: number): Result<Nota, NotaInvalida> {
    if (typeof valor !== 'number' || !Number.isFinite(valor)) {
      return falha({ tipo: 'NotaInvalida', motivo: `a nota precisa ser um número: ${valor}` })
    }
    if (valor < NOTA_MINIMA || valor > NOTA_MAXIMA) {
      return falha({
        tipo: 'NotaInvalida',
        motivo: `a nota vai de ${NOTA_MINIMA} a ${NOTA_MAXIMA}: ${valor}`,
      })
    }
    return ok(new Nota(Math.round(valor * 10) / 10))
  }

  /** "4,9"; 5 vira "5,0". */
  get formatada(): string {
    return this.valor.toFixed(1).replace('.', ',')
  }

  /** Quantas das 5 estrelas ficam cheias: 4,9 dá 5; 4,4 dá 4; 4,5 dá 5. */
  estrelasCheias(): number {
    return Math.round(this.valor)
  }

  eInteira(): boolean {
    return Number.isInteger(this.valor)
  }

  igualA(outra: Nota): boolean {
    return this.valor === outra.valor
  }
}
