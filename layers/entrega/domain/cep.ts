import { falha, ok, type Result } from '#layers/shared'

// T-0405 · REQ-04-09 (docs/domain/entrega.md, RT22, RNF-08): o CEP só vive o tempo da
// simulação — nunca é persistido. `toJSON` esconde o valor: um `JSON.stringify` acidental (para
// `localStorage`, cookie, log) não leva o CEP junto. Quem precisa dos dígitos (o adaptador HTTP)
// lê `digitos` explicitamente.
export const MENSAGEM_CEP_INVALIDO = 'Digite o CEP completo, com 8 números.'

export type CepInvalido = {
  readonly tipo: 'CepInvalido'
  readonly mensagem: string
}

const IGNORADOS = /[\s.-]/g
const OITO_DIGITOS = /^\d{8}$/

export class Cep {
  private constructor(readonly digitos: string) {
    Object.freeze(this)
  }

  static criar(texto: string): Result<Cep, CepInvalido> {
    const limpo = texto.replace(IGNORADOS, '')
    if (!OITO_DIGITOS.test(limpo)) {
      return falha({ tipo: 'CepInvalido', mensagem: MENSAGEM_CEP_INVALIDO })
    }
    return ok(new Cep(limpo))
  }

  /** Para o campo, enquanto o cliente digita: só dígitos, no máximo 8, com o traço depois do 5º. */
  static mascarar(texto: string): string {
    const digitos = texto.replace(/\D/g, '').slice(0, 8)
    return digitos.length > 5 ? `${digitos.slice(0, 5)}-${digitos.slice(5)}` : digitos
  }

  get formatado(): string {
    return `${this.digitos.slice(0, 5)}-${this.digitos.slice(5)}`
  }

  toJSON(): string {
    return '[cep]'
  }

  toString(): string {
    return '[cep]'
  }
}
