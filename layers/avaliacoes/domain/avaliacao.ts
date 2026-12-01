import { falha, ok, type Result } from '#layers/shared'
import { Nota, type NotaInvalida } from './nota'

// T-0702 · REQ-07-03, REQ-07-04 (docs/domain/avaliacoes.md): uma avaliação de um comprador, com o
// que a tela mostra — avatar (iniciais), nome, cidade, data, estrelas e comentário. Imutável.
// A nota de uma avaliação é sempre inteira (a média é que tem casa decimal). A cidade pode faltar:
// some da linha. O texto é texto puro; quem desenha nunca o trata como HTML.
export type AvaliacaoInvalida = {
  readonly tipo: 'AvaliacaoInvalida'
  readonly campo: string
  readonly motivo: string
}

export type DadosDaAvaliacao = {
  readonly id: string
  readonly autor: string
  readonly iniciais: string
  readonly cidade?: string | null
  readonly data: Date
  readonly nota: number
  readonly texto: string
}

const INICIAIS = /^\p{L}{1,2}$/u

function invalida(campo: string, motivo: string): Result<never, AvaliacaoInvalida> {
  return falha({ tipo: 'AvaliacaoInvalida', campo, motivo })
}

export class Avaliacao {
  private constructor(
    readonly id: string,
    readonly autor: string,
    readonly iniciais: string,
    readonly cidade: string | undefined,
    readonly data: Date,
    readonly nota: Nota,
    readonly texto: string,
  ) {
    Object.freeze(this)
  }

  static criar(dados: DadosDaAvaliacao): Result<Avaliacao, AvaliacaoInvalida | NotaInvalida> {
    if (!dados.autor.trim()) return invalida('autor', 'o nome do autor está vazio')
    if (!INICIAIS.test(dados.iniciais)) {
      return invalida('iniciais', `as iniciais têm 1 ou 2 letras: "${dados.iniciais}"`)
    }
    if (Number.isNaN(dados.data.getTime())) return invalida('data', 'data inválida')

    const nota = Nota.criar(dados.nota)
    if (!nota.ok) return nota
    if (!nota.valor.eInteira()) {
      return invalida('nota', `a nota de uma avaliação é inteira: ${dados.nota}`)
    }

    const cidade = dados.cidade?.trim() || undefined
    return ok(
      new Avaliacao(
        dados.id,
        dados.autor,
        dados.iniciais,
        cidade,
        new Date(dados.data.getTime()),
        nota.valor,
        dados.texto,
      ),
    )
  }

  /** A cidade, quando há; sem cidade, nada (a linha mostra só a data). */
  local(): string | undefined {
    return this.cidade
  }

  /** A data como "AAAA-MM-DD", em UTC — o `datetime` do `<time>`. */
  get dataIso(): string {
    return this.data.toISOString().slice(0, 10)
  }

  /** A assinatura do depoimento no carrossel: "Fernanda S., Caxias do Sul" (cidade sem a UF). Se
   *  o nome já diz a cidade ("Cliente de Curitiba"), fica só o nome, como no protótipo. */
  assinatura(): string {
    const cidade = this.cidade?.split(',')[0]?.trim()
    if (!cidade || this.autor.includes(cidade)) return this.autor
    return `${this.autor}, ${cidade}`
  }
}
