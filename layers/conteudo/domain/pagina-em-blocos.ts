import type { HtmlSeguro, Imagem } from '#layers/shared'
import type { BlocoDeTexto, Video } from './bloco-de-texto'
import type { Banner, Destaque, PerguntaFrequente, SeoDaPagina } from './pagina-inicial'

// T-2101 · REQ-21-01, REQ-21-02, REQ-21-03 (docs/domain/conteudo.md): a landing page montada por
// blocos. Modelo raso, como a Home: o conteúdo editorial (textos, banners, perguntas) mora aqui; os
// blocos que mostram dado de outro contexto (vitrine, lojas, avaliações, marcas, busca) só dizem
// ONDE ficam e, no caso da vitrine, QUAL categoria mostrar. Quem busca é a página (composição),
// cada bloco no seu contexto. União fechada por `tipo`: um tipo novo só entra com task; o que a
// API mandar fora desta lista é ignorado no adaptador (a página não quebra).

/** Banner de campanha (o `CarrosselBanners` da Home). */
export type BlocoBanner = { readonly tipo: 'banner'; readonly banners: readonly Banner[] }

/** A apresentação com o H1 (o `SobreHero` do Sobre nós): parágrafos e, opcionalmente, um vídeo. */
export type BlocoAbertura = {
  readonly tipo: 'abertura'
  readonly blocos: readonly BlocoDeTexto[]
  readonly video: Video | null
}

/** Benefícios e selos (o `BlocoBeneficios` da Home). */
export type BlocoBeneficios = {
  readonly tipo: 'beneficios'
  readonly titulo: string
  readonly itens: readonly Destaque[]
}

/** O filtro de pneus por medida, aro e veículo (Catálogo). */
export type BlocoBusca = { readonly tipo: 'busca' }

/** Até 8 produtos de uma categoria (Catálogo), no `CardProduto`. */
export type BlocoVitrine = {
  readonly tipo: 'vitrine'
  readonly titulo: string
  readonly texto: string | null
  /** O slug da categoria cujos produtos aparecem (ex.: `carros-aro-17`). */
  readonly categoria: string
  /** "Ver todos": rótulo e destino; `null` sem link. */
  readonly link: { readonly rotulo: string; readonly href: string } | null
}

/** O carrossel das marcas (a lista vem da navegação). */
export type BlocoMarcas = { readonly tipo: 'marcas' }

/** As lojas físicas (Lojas), nos `CartaoLoja`. */
export type BlocoLojas = { readonly tipo: 'lojas' }

/** A faixa "O que dizem os clientes" (Avaliações). */
export type BlocoAvaliacoes = { readonly tipo: 'avaliacoes' }

/** Texto rico: título (H2) e blocos de texto, como nas políticas (`BlocosDeTexto`). */
export type BlocoTextoRico = {
  readonly tipo: 'texto'
  readonly titulo: string
  readonly blocos: readonly BlocoDeTexto[]
}

/** Texto de apoio de SEO, recolhido com "Ler mais" (`TextoDeApoio`), com imagem opcional. */
export type BlocoTextoDeApoio = {
  readonly tipo: 'textoDeApoio'
  readonly titulo: string
  readonly html: HtmlSeguro
  readonly imagem: Imagem | null
}

/** Perguntas frequentes no acordeão; viram o `FAQPage` da página. */
export type BlocoPerguntas = {
  readonly tipo: 'perguntas'
  readonly titulo: string
  readonly itens: readonly PerguntaFrequente[]
}

/** A chamada de contato com WhatsApp e e-mail (`BlocoContato`; os canais vêm da navegação). */
export type BlocoChamadaDeContato = {
  readonly tipo: 'contato'
  readonly titulo: string
  readonly html: HtmlSeguro
}

export type BlocoDaPagina =
  | BlocoBanner
  | BlocoAbertura
  | BlocoBeneficios
  | BlocoBusca
  | BlocoVitrine
  | BlocoMarcas
  | BlocoLojas
  | BlocoAvaliacoes
  | BlocoTextoRico
  | BlocoTextoDeApoio
  | BlocoPerguntas
  | BlocoChamadaDeContato

export type TipoDeBlocoDaPagina = BlocoDaPagina['tipo']

export const TIPOS_DE_BLOCO_DA_PAGINA: readonly TipoDeBlocoDaPagina[] = [
  'banner',
  'abertura',
  'beneficios',
  'busca',
  'vitrine',
  'marcas',
  'lojas',
  'avaliacoes',
  'texto',
  'textoDeApoio',
  'perguntas',
  'contato',
]

export type PaginaEmBlocos = {
  readonly slug: string
  /** O H1 da página. */
  readonly titulo: string
  readonly seo: SeoDaPagina
  /** `false`: a página leva `noindex` (ex.: conteúdo de exemplo, campanha encerrada). */
  readonly indexavel: boolean
  readonly blocos: readonly BlocoDaPagina[]
}

/** REQ-21-03: os blocos na ordem de exibição, com um H1 só. A primeira `abertura` leva o H1; as
 *  outras são descartadas. Sem `abertura`, uma vazia (só o título) entra depois dos banners do
 *  começo da página, para o H1 nunca faltar nem vir depois do conteúdo. */
export function blocosParaExibir(pagina: PaginaEmBlocos): readonly BlocoDaPagina[] {
  const primeira = pagina.blocos.findIndex((bloco) => bloco.tipo === 'abertura')
  if (primeira >= 0) {
    return pagina.blocos.filter((bloco, indice) => bloco.tipo !== 'abertura' || indice === primeira)
  }
  const aposOsBanners = pagina.blocos.findIndex((bloco) => bloco.tipo !== 'banner')
  const corte = aposOsBanners < 0 ? pagina.blocos.length : aposOsBanners
  const abertura: BlocoAbertura = { tipo: 'abertura', blocos: [], video: null }
  return [...pagina.blocos.slice(0, corte), abertura, ...pagina.blocos.slice(corte)]
}

/** Se a página tem algum bloco do tipo (a página só busca o que algum bloco mostra). */
export function temBloco(pagina: PaginaEmBlocos, tipo: TipoDeBlocoDaPagina): boolean {
  return pagina.blocos.some((bloco) => bloco.tipo === tipo)
}

/** As categorias das vitrines, sem repetição, na ordem em que aparecem. */
export function categoriasDasVitrines(pagina: PaginaEmBlocos): readonly string[] {
  const categorias = pagina.blocos.flatMap((bloco) =>
    bloco.tipo === 'vitrine' ? [bloco.categoria] : [],
  )
  return [...new Set(categorias)]
}

/** As perguntas de todos os blocos `perguntas`, na ordem (o `FAQPage` é um só por página). */
export function perguntasDaPagina(pagina: PaginaEmBlocos): readonly PerguntaFrequente[] {
  return pagina.blocos.flatMap((bloco) => (bloco.tipo === 'perguntas' ? bloco.itens : []))
}
