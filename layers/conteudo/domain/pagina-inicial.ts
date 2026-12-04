import type { HtmlSeguro, Imagem } from '#layers/shared'

// T-0901 · REQ-09-01, REQ-09-05, REQ-09-08, REQ-09-11, REQ-09-12, REQ-09-13, REQ-09-14
// (docs/domain/conteudo.md): os blocos editoriais da Home. Modelo raso de propósito — tipos de
// dado, sem classes (Conteúdo é quase só leitura e exibição). Produtos, lojas e avaliações da Home
// não moram aqui: vêm dos próprios contextos e quem junta é a página (app/pages/index.vue).

/** Até 3 banners na Home; quem troca é o usuário (sem rotação automática). */
export const MAXIMO_DE_BANNERS = 3

/** Os 3 artigos mais recentes do blog. */
export const MAXIMO_DE_ARTIGOS = 3

/** Arte própria por tela: 1440×320 no computador e 390×290, mais alta, no celular. */
export type ImagensDoBanner = {
  readonly computador: Imagem
  readonly celular: Imagem
}

export type Banner = {
  readonly id: string
  readonly titulo: string
  readonly texto: string
  readonly chamada: string
  /** `null`: banner sem link. */
  readonly href: string | null
  readonly imagens: ImagensDoBanner
}

/** Benefícios e itens de "Compre com segurança": um nome de ícone curto, título e texto. */
export type Destaque = {
  readonly icone: string
  readonly titulo: string
  readonly texto: string
}

export type OpcaoDeEntrega = {
  readonly titulo: string
  readonly texto: string
}

export type ArtigoDoBlog = {
  readonly titulo: string
  readonly resumo: string
  readonly categoria: string
  /** "AAAA-MM-DD" (data válida, conferida na borda); a tela formata com `shared/formatacao`. */
  readonly data: string
  /** O endereço do artigo: interno (`/blog/<slug>`) ou http(s). */
  readonly href: string
  readonly imagem: Imagem
}

export type TextoDeApoioDaHome = {
  /** O H1 da Home (pedido da liveSEO). */
  readonly titulo: string
  readonly html: HtmlSeguro
}

export type PerguntaFrequente = {
  readonly pergunta: string
  readonly resposta: HtmlSeguro
}

export type SeoDaPagina = {
  readonly titulo: string
  readonly descricao: string
}

export type PaginaInicial = {
  readonly banners: readonly Banner[]
  readonly beneficios: readonly Destaque[]
  readonly entrega: readonly OpcaoDeEntrega[]
  readonly seguranca: readonly Destaque[]
  readonly blog: readonly ArtigoDoBlog[]
  readonly textoApoio: TextoDeApoioDaHome
  readonly faq: readonly PerguntaFrequente[]
  readonly seo: SeoDaPagina
}
