import type { LojaResumo } from './loja-resumo'
import {
  fechamentoDe,
  type Fechamento,
  type PerguntaDaLoja,
  type SeoDaLoja,
  type TextoDeApoioDaLoja,
} from './textos-da-loja'

// T-1204 · REQ-12-01, REQ-12-02, REQ-12-03, REQ-12-05 (docs/domain/lojas.md): o hub `/lojas`. As
// lojas ficam na ordem da API (é a ordem de exibição). Sem lojas é um hub válido (a tela mostra o
// estado vazio). Imutável; `de`/`paraDados` atravessam o payload do Nuxt.
export type DadosDoHubDeLojas = {
  readonly titulo: string
  readonly intro: string
  readonly lojas: readonly LojaResumo[]
  readonly textoApoio?: TextoDeApoioDaLoja
  readonly faq: readonly PerguntaDaLoja[]
  readonly seo: SeoDaLoja
}

export class HubDeLojas {
  readonly titulo: string
  readonly intro: string
  readonly lojas: readonly LojaResumo[]
  readonly textoApoio?: TextoDeApoioDaLoja
  readonly faq: readonly PerguntaDaLoja[]
  readonly seo: SeoDaLoja

  private constructor(dados: DadosDoHubDeLojas) {
    this.titulo = dados.titulo
    this.intro = dados.intro
    this.lojas = Object.freeze([...dados.lojas])
    this.textoApoio = dados.textoApoio
    this.faq = Object.freeze([...dados.faq])
    this.seo = dados.seo
    Object.freeze(this)
  }

  static de(dados: DadosDoHubDeLojas): HubDeLojas {
    return new HubDeLojas(dados)
  }

  paraDados(): DadosDoHubDeLojas {
    return {
      titulo: this.titulo,
      intro: this.intro,
      lojas: this.lojas,
      textoApoio: this.textoApoio,
      faq: this.faq,
      seo: this.seo,
    }
  }

  /** As cidades onde dá para agendar pelo site ("Três jeitos de comprar"), na ordem do hub. */
  cidadesComAgendamento(): readonly string[] {
    return this.lojas.filter((loja) => loja.temAgendamento()).map((loja) => loja.cidade)
  }

  /** O texto da liveSEO no lugar do FAQ, mesmo havendo perguntas; sem ele, o FAQ. */
  fechamento(): Fechamento {
    return fechamentoDe(this.textoApoio, this.faq)
  }
}
