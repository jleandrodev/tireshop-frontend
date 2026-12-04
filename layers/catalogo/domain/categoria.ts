import type { HtmlSeguro, Imagem, Migalha, Slug } from '#layers/shared'

// T-0307/T-0310/T-0316/T-0318 · REQ-03-01, REQ-03-15, REQ-03-16 (docs/domain/catalogo.md): a
// categoria (departamento, aro, medida ou marca) que abre a listagem. Tipo passivo, mesmo padrão
// de `ProdutoResumo` — sem invariante própria (o `slug` já vem validado). `titulo`/`migalhas`
// (T-0316), `seo`/`faq` (T-0318) e `arte` (T-1432) entraram quando a tela/os metadados
// precisaram; a busca pré-preenchida continua fora.
export type TipoDeCategoria = 'departamento' | 'aro' | 'medida' | 'marca'

export type DepartamentoDaCategoria = {
  readonly slug: string
  readonly nome: string
  readonly icone: string
}

export type TextoDeApoioDaCategoria = {
  readonly titulo: string | null
  readonly html: HtmlSeguro
}

/** O banner da primeira dobra, ao lado do filtro: uma arte por tamanho e o destino, se houver. */
export type ArteDaCategoria = {
  readonly computador: Imagem
  readonly celular: Imagem
  readonly href: string | null
}

export type SeoDaCategoria = {
  readonly titulo: string
  readonly descricao: string
}

export type ItemDeFaqDaCategoria = {
  readonly pergunta: string
  readonly respostaHtml: string
}

export type Categoria = {
  readonly slug: Slug
  readonly tipo: TipoDeCategoria
  readonly titulo: string
  readonly migalhas: readonly Migalha[]
  readonly seo: SeoDaCategoria
  readonly faq: readonly ItemDeFaqDaCategoria[]
  readonly arte?: ArteDaCategoria
  readonly departamento?: DepartamentoDaCategoria
  readonly textoApoio?: TextoDeApoioDaCategoria
}

/** A categoria de medida pré-seleciona a medida; a de aro, o aro; as demais partem de medida. */
export function abaInicialDaBusca(categoria: Categoria): 'medida' | 'aro' {
  return categoria.tipo === 'aro' ? 'aro' : 'medida'
}

const REGEX_SLUG_DE_MEDIDA = /^(\d+)-(\d+)-r(.+)$/i
const REGEX_SLUG_DE_ARO = /-aro-(.+)$/i

export type FiltroInicialDaBusca = { largura?: number; altura?: number; aro?: string }

/** A medida ou o aro pré-selecionado vem do próprio slug (mesmo formato de `slugDaMedida`/
 *  `slugDoAro`, T-0504) — não depende de um campo novo no contrato da API. */
export function filtroInicial(categoria: Categoria): FiltroInicialDaBusca | undefined {
  const slug = categoria.slug.valor

  if (categoria.tipo === 'medida') {
    const resultado = REGEX_SLUG_DE_MEDIDA.exec(slug)
    if (!resultado) return undefined
    return { largura: Number(resultado[1]), altura: Number(resultado[2]), aro: resultado[3] }
  }

  if (categoria.tipo === 'aro') {
    const resultado = REGEX_SLUG_DE_ARO.exec(slug)
    if (!resultado) return undefined
    return { aro: resultado[1] }
  }

  return undefined
}
