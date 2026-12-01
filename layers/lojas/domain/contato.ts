import { falha, linkDoWhatsapp, ok, type Result } from '#layers/shared'
import { valorDeLojaInvalido, type ValorDeLojaInvalido } from './erros'

// T-1201 · REQ-12-13, REQ-12-20 (docs/domain/lojas.md): o telefone e os WhatsApps da **loja**
// (nunca os do e-commerce, ADR 0009). WhatsApp em E.164 sem "+": só dígitos, começando por 55, com
// DDD e número (12 ou 13 dígitos). O primeiro é o principal. O telefone é texto como veio ("(11)
// 2619.0748"): a comparação com o WhatsApp é pelos dígitos.
export type DadosDoContato = {
  readonly telefone: string
  readonly whatsapp: readonly string[]
  readonly instagram?: string
  readonly facebook?: string
}

const FORMATO_WHATSAPP = /^55\d{10,11}$/

function soDigitos(valor: string): string {
  return valor.replace(/\D/g, '')
}

export class Contato {
  readonly telefone: string
  readonly whatsapp: readonly string[]
  readonly instagram?: string
  readonly facebook?: string

  private constructor(
    dados: DadosDoContato,
    private readonly principal: string,
  ) {
    this.telefone = dados.telefone
    this.whatsapp = Object.freeze([...dados.whatsapp])
    this.instagram = dados.instagram
    this.facebook = dados.facebook
    Object.freeze(this)
  }

  static criar(dados: DadosDoContato): Result<Contato, ValorDeLojaInvalido> {
    const principal = dados.whatsapp[0]
    if (principal === undefined) {
      return falha(valorDeLojaInvalido('a loja precisa de ao menos um WhatsApp'))
    }
    const invalido = dados.whatsapp.find((numero) => !FORMATO_WHATSAPP.test(numero))
    if (invalido !== undefined) {
      return falha(
        valorDeLojaInvalido(`WhatsApp precisa ser só dígitos, começando por 55: "${invalido}"`),
      )
    }
    return ok(new Contato(dados, principal))
  }

  whatsappPrincipal(): string {
    return this.principal
  }

  /** Os WhatsApps que não são o próprio telefone (card "Telefone e WhatsApp", sem repetir). */
  whatsappsAlemDoTelefone(): readonly string[] {
    const telefone = `55${soDigitos(this.telefone)}`
    return this.whatsapp.filter((numero) => numero !== telefone)
  }

  /** `https://wa.me/<principal>`; com mensagem, `?text=` codificado. */
  linkWhatsapp(mensagem?: string): string {
    const link = linkDoWhatsapp(this.whatsappPrincipal())
    return mensagem ? `${link}?text=${encodeURIComponent(mensagem)}` : link
  }

  paraDados(): DadosDoContato {
    return {
      telefone: this.telefone,
      whatsapp: this.whatsapp,
      instagram: this.instagram,
      facebook: this.facebook,
    }
  }
}
