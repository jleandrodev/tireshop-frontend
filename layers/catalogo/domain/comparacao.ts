import { falha, ok, type Result } from '#layers/shared'

// T-0801 · REQ-08-01, REQ-08-02 (docs/domain/catalogo.md, agregado `Comparacao`): a escolha do
// Comparar — só os códigos, em ordem, de vida curta e no cliente. No máximo 4, sem repetidos, e
// comparável a partir de 2. Imutável: cada operação devolve uma nova `Comparacao`. `deTexto` e
// `paraTexto` são o caminho de ida e volta do `?p=` da URL (quem lê a URL é a tela, T-0810).

/** Mais do que isto não cabe lado a lado (RF-11). */
export const MAXIMO_DA_COMPARACAO = 4
/** Com menos do que isto, não há o que comparar (a tela mostra o estado vazio). */
export const MINIMO_DA_COMPARACAO = 2

export type ComparacaoCheia = {
  readonly tipo: 'ComparacaoCheia'
  readonly maximo: number
}

export type ComparacaoInsuficiente = {
  readonly tipo: 'ComparacaoInsuficiente'
  readonly minimo: number
}

/** Sem espaços nas pontas, sem vazios, sem repetidos (fica o primeiro) e só os 4 primeiros. */
function normalizar(ids: readonly string[]): string[] {
  const resultado: string[] = []
  for (const bruto of ids) {
    const id = bruto.trim()
    if (!id || resultado.includes(id)) continue
    resultado.push(id)
    if (resultado.length === MAXIMO_DA_COMPARACAO) break
  }
  return resultado
}

export class Comparacao {
  readonly ids: readonly string[]

  private constructor(ids: readonly string[]) {
    this.ids = Object.freeze([...ids])
    Object.freeze(this)
  }

  static vazia(): Comparacao {
    return new Comparacao([])
  }

  /** Aceita qualquer lista (da sessão, por exemplo) e a deixa dentro das invariantes. */
  static de(ids: readonly string[]): Comparacao {
    return new Comparacao(normalizar(ids))
  }

  /** O valor de `?p=` ("3084,3026"). */
  static deTexto(texto: string): Comparacao {
    return Comparacao.de(texto.split(','))
  }

  get tamanho(): number {
    return this.ids.length
  }

  contem(id: string): boolean {
    return this.ids.includes(id.trim())
  }

  estaCheia(): boolean {
    return this.ids.length >= MAXIMO_DA_COMPARACAO
  }

  podeComparar(): boolean {
    return this.ids.length >= MINIMO_DA_COMPARACAO
  }

  /** Repetido não muda nada (e não é erro); o quinto é `ComparacaoCheia`. */
  adicionar(id: string): Result<Comparacao, ComparacaoCheia> {
    if (this.contem(id)) return ok(new Comparacao(this.ids))
    if (this.estaCheia()) return falha({ tipo: 'ComparacaoCheia', maximo: MAXIMO_DA_COMPARACAO })
    return ok(Comparacao.de([...this.ids, id]))
  }

  remover(id: string): Comparacao {
    const alvo = id.trim()
    return new Comparacao(this.ids.filter((atual) => atual !== alvo))
  }

  limpar(): Comparacao {
    return Comparacao.vazia()
  }

  paraTexto(): string {
    return this.ids.join(',')
  }
}
