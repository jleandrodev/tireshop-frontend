import { falha, ok, type Result } from '#layers/shared'
import type { Avaliacao } from './avaliacao'
import type { Nota } from './nota'

// T-0702 · REQ-07-03, REQ-07-06 (docs/domain/avaliacoes.md): a nota, o total e os depoimentos em
// destaque — da loja (faixa "O que dizem os clientes") ou de um produto (o carrossel da seção).
// `ilustrativo` só informa que os dados ainda não são da Trustvox (dúvida D4); a tela não muda.
// Sem avaliações não há nota: `semAvaliacoes()` é o resumo vazio (a seção some).
export type ResumoInvalido = {
  readonly tipo: 'ResumoInvalido'
  readonly motivo: string
}

export type DadosDoResumo = {
  readonly nota: Nota | undefined
  readonly total: number
  readonly destaques: readonly Avaliacao[]
  readonly ilustrativo: boolean
}

export class ResumoAvaliacoes {
  private constructor(
    readonly nota: Nota | undefined,
    readonly total: number,
    readonly destaques: readonly Avaliacao[],
    readonly ilustrativo: boolean,
  ) {
    Object.freeze(this)
  }

  static criar(dados: DadosDoResumo): Result<ResumoAvaliacoes, ResumoInvalido> {
    if (!Number.isInteger(dados.total) || dados.total < 0) {
      return falha({
        tipo: 'ResumoInvalido',
        motivo: `total precisa ser inteiro >= 0: ${dados.total}`,
      })
    }
    if (dados.total > 0 && !dados.nota) {
      return falha({ tipo: 'ResumoInvalido', motivo: 'resumo com avaliações precisa de nota' })
    }
    return ok(
      new ResumoAvaliacoes(
        dados.total > 0 ? dados.nota : undefined,
        dados.total,
        Object.freeze([...dados.destaques]),
        dados.ilustrativo,
      ),
    )
  }

  static semAvaliacoes(ilustrativo = false): ResumoAvaliacoes {
    return new ResumoAvaliacoes(undefined, 0, Object.freeze([]), ilustrativo)
  }

  temAvaliacoes(): boolean {
    return this.total > 0
  }

  /** Há avaliações além das que o carrossel mostra: a lista "Todas as avaliações" aparece. */
  temListaCompleta(): boolean {
    return this.total > this.destaques.length
  }

  /** O mesmo resumo com só os `quantidade` primeiros destaques. */
  limitarDestaques(quantidade: number): ResumoAvaliacoes {
    if (this.destaques.length <= quantidade) return this
    return new ResumoAvaliacoes(
      this.nota,
      this.total,
      Object.freeze(this.destaques.slice(0, quantidade)),
      this.ilustrativo,
    )
  }
}
