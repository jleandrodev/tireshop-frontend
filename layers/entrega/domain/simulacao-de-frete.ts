import type { Dinheiro } from '#layers/shared'
import type { PrazoEntrega } from './prazo-entrega'

// T-0406 · REQ-04-09 (docs/domain/entrega.md, RT68): o resultado da simulação, só leitura. O
// frete é o valor que a API mandou (`Dinheiro`), "grátis" ou "a calcular" — o front formata, não
// calcula. A oficina conveniada não é ponto de retirada: o texto diz que o pneu chega nela.
export type TipoDeEntrega = 'endereco' | 'oficina'

export type Frete = Dinheiro | 'gratis' | 'a_calcular'

export class SimulacaoDeFrete {
  private constructor(
    readonly prazo: PrazoEntrega,
    readonly frete: Frete,
    readonly tipo: TipoDeEntrega,
    readonly mensagem?: string,
  ) {
    Object.freeze(this)
  }

  static de(dados: {
    prazo: PrazoEntrega
    frete: Frete
    tipo: TipoDeEntrega
    mensagem?: string
  }): SimulacaoDeFrete {
    return new SimulacaoDeFrete(dados.prazo, dados.frete, dados.tipo, dados.mensagem)
  }

  textoDoFrete(textoACalcular = 'Frete calculado no carrinho'): string {
    if (this.frete === 'gratis') return 'Frete grátis'
    if (this.frete === 'a_calcular') return textoACalcular
    return this.frete.formatar()
  }

  /** "Chega em 2 a 4 dias úteis · Frete grátis" (na oficina: "… na oficina conveniada · …"). */
  resumo(textoACalcular?: string): string {
    const onde = this.tipo === 'oficina' ? ' na oficina conveniada' : ''
    return `${this.prazo.texto()}${onde} · ${this.textoDoFrete(textoACalcular)}`
  }
}
