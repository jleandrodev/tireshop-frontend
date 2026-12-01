import type { ProdutoResumo } from '#layers/catalogo'
import { falha, ok, Slug, type Imagem, type Result } from '#layers/shared'
import type { BannerLoja } from './banner-loja'
import type { Contato } from './contato'
import type { Endereco } from './endereco'
import { valorDeLojaInvalido, type ValorDeLojaInvalido } from './erros'
import {
  grupoInicial,
  ordenarGruposDeMarcas,
  type GrupoDeMarcas,
  type TipoDeGrupoDeMarcas,
} from './grupo-de-marcas'
import type { Horario } from './horario'
import {
  fechamentoDe,
  type Fechamento,
  type PerguntaDaLoja,
  type SeoDaLoja,
  type TextoDeApoioDaLoja,
} from './textos-da-loja'

// T-1203 · REQ-12-10, REQ-12-11, REQ-12-14, REQ-12-19 (docs/domain/lojas.md, ADR 0009): a página
// de loja inteira, raiz do agregado (identidade: `slug`). A página se monta pelo conteúdo: com
// banners, carrossel + introdução clara; sem banners, o hero preto — nunca os dois. A vitrine é o
// `ProdutoResumo` do Catálogo (só o tipo; o preço é o da loja, como veio da API). Imutável;
// `criar` valida o que é da loja (as partes já validaram na própria criação), `de` só junta (é o
// caminho de volta do payload do Nuxt, com `paraDados()`, como `Produto` no módulo 04).
export type Abertura = 'banners_e_introducao' | 'hero'

export type ServicoDaLoja = {
  readonly nome: string
  readonly texto?: string
  readonly foto?: Imagem
}

export type CondicaoDaLoja = {
  readonly icone: string
  readonly titulo: string
  readonly texto: string
}

export type MapaDaLoja = {
  /** Abre o Google Maps (link externo). */
  readonly link: string
  /** Só carrega depois do toque (ADR 0012). */
  readonly embed: string
}

export type DadosDaLoja = {
  readonly slug: string
  readonly cidade: string
  readonly uf: string
  readonly nome: string
  readonly endereco: Endereco
  readonly horario: Horario
  readonly contato: Contato
  readonly foto: Imagem
  readonly servicosResumo: readonly string[]
  readonly agendamentoUrl?: string
  readonly cnpj?: string
  readonly apresentacao: string
  readonly orcamentoUrl: string
  readonly banners: readonly BannerLoja[]
  readonly vitrine: readonly ProdutoResumo[]
  /** `ilustrativo.vitrine` da API: os produtos ainda são exemplo (D6 do PRD). */
  readonly vitrineIlustrativa: boolean
  readonly servicos: readonly ServicoDaLoja[]
  readonly marcas: readonly GrupoDeMarcas[]
  readonly mapa: MapaDaLoja
  readonly condicoes: readonly CondicaoDaLoja[]
  readonly textoApoio?: TextoDeApoioDaLoja
  readonly faq: readonly PerguntaDaLoja[]
  readonly seo: SeoDaLoja
}

export class Loja {
  readonly slug: string
  readonly cidade: string
  readonly uf: string
  readonly nome: string
  readonly endereco: Endereco
  readonly horario: Horario
  readonly contato: Contato
  readonly foto: Imagem
  readonly servicosResumo: readonly string[]
  readonly agendamentoUrl?: string
  readonly cnpj?: string
  readonly apresentacao: string
  readonly orcamentoUrl: string
  readonly banners: readonly BannerLoja[]
  readonly vitrine: readonly ProdutoResumo[]
  readonly vitrineIlustrativa: boolean
  readonly servicos: readonly ServicoDaLoja[]
  readonly marcas: readonly GrupoDeMarcas[]
  readonly mapa: MapaDaLoja
  readonly condicoes: readonly CondicaoDaLoja[]
  readonly textoApoio?: TextoDeApoioDaLoja
  readonly faq: readonly PerguntaDaLoja[]
  readonly seo: SeoDaLoja

  private constructor(dados: DadosDaLoja) {
    this.slug = dados.slug
    this.cidade = dados.cidade
    this.uf = dados.uf
    this.nome = dados.nome
    this.endereco = dados.endereco
    this.horario = dados.horario
    this.contato = dados.contato
    this.foto = dados.foto
    this.servicosResumo = Object.freeze([...dados.servicosResumo])
    this.agendamentoUrl = dados.agendamentoUrl
    this.cnpj = dados.cnpj
    this.apresentacao = dados.apresentacao
    this.orcamentoUrl = dados.orcamentoUrl
    this.banners = Object.freeze([...dados.banners])
    this.vitrine = Object.freeze([...dados.vitrine])
    this.vitrineIlustrativa = dados.vitrineIlustrativa
    this.servicos = Object.freeze([...dados.servicos])
    this.marcas = Object.freeze([...dados.marcas])
    this.mapa = dados.mapa
    this.condicoes = Object.freeze([...dados.condicoes])
    this.textoApoio = dados.textoApoio
    this.faq = Object.freeze([...dados.faq])
    this.seo = dados.seo
    Object.freeze(this)
  }

  static criar(dados: DadosDaLoja): Result<Loja, ValorDeLojaInvalido> {
    const slug = Slug.de(dados.slug)
    if (!slug.ok) return falha(valorDeLojaInvalido(`slug da loja: ${slug.erro.motivo}`))
    if (!dados.orcamentoUrl.trim()) {
      return falha(valorDeLojaInvalido('a loja precisa da URL de orçamento'))
    }
    return ok(new Loja(dados))
  }

  /** Sem validar: só para o que já foi validado (o reviver do payload do Nuxt). */
  static de(dados: DadosDaLoja): Loja {
    return new Loja(dados)
  }

  paraDados(): DadosDaLoja {
    return {
      slug: this.slug,
      cidade: this.cidade,
      uf: this.uf,
      nome: this.nome,
      endereco: this.endereco,
      horario: this.horario,
      contato: this.contato,
      foto: this.foto,
      servicosResumo: this.servicosResumo,
      agendamentoUrl: this.agendamentoUrl,
      cnpj: this.cnpj,
      apresentacao: this.apresentacao,
      orcamentoUrl: this.orcamentoUrl,
      banners: this.banners,
      vitrine: this.vitrine,
      vitrineIlustrativa: this.vitrineIlustrativa,
      servicos: this.servicos,
      marcas: this.marcas,
      mapa: this.mapa,
      condicoes: this.condicoes,
      textoApoio: this.textoApoio,
      faq: this.faq,
      seo: this.seo,
    }
  }

  /** Duas lojas com o mesmo slug são a mesma loja. */
  igual(outra: Loja): boolean {
    return this.slug === outra.slug
  }

  /** A regra dos três componentes de abertura (26/11): nunca carrossel e hero juntos. */
  abertura(): Abertura {
    return this.banners.length > 0 ? 'banners_e_introducao' : 'hero'
  }

  /** "Agendar serviço" só existe quando a API manda a URL. */
  temAgendamento(): boolean {
    return this.agendamentoUrl !== undefined
  }

  /** "Ofertas da loja" só aparece com ao menos um produto. */
  temVitrine(): boolean {
    return this.vitrine.length > 0
  }

  whatsappPrincipal(): string {
    return this.contato.whatsappPrincipal()
  }

  linkWhatsapp(mensagem?: string): string {
    return this.contato.linkWhatsapp(mensagem)
  }

  /** Para onde o clique no banner leva. */
  destinoDoBanner(banner: BannerLoja): string {
    switch (banner.destino.tipo) {
      case 'mapa':
        return this.mapa.link
      case 'whatsapp':
        return this.linkWhatsapp()
      case 'orcamento':
        return this.orcamentoUrl
      case 'url':
        return banner.destino.url
    }
  }

  /** Na ordem pneus, freios, suspensão, filtros, óleo, outras; sem grupo vazio (T-1202). */
  gruposDeMarcas(): readonly GrupoDeMarcas[] {
    return ordenarGruposDeMarcas(this.marcas)
  }

  /** A guia de marcas que abre: Pneus. */
  grupoInicialDeMarcas(): TipoDeGrupoDeMarcas | undefined {
    return grupoInicial(this.marcas)
  }

  /** O fim da página: o texto da liveSEO, senão o FAQ, senão nada. */
  fechamento(): Fechamento {
    return fechamentoDe(this.textoApoio, this.faq)
  }
}
