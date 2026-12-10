import type { HtmlSeguro, Imagem } from '#layers/shared'
import type { ProdutoResumo } from '#layers/catalogo'
import type { BlocoDeTexto } from '#layers/conteudo'
import type { Autor, AutorResumo } from './autor'

// T-1604 · REQ-16-01, REQ-16-03 (docs/domain/blog.md): artigo, categoria e a home do blog.
export type Seo = { readonly titulo: string; readonly descricao: string }

/** T-2003: `total` (artigos publicados) só quando a API manda (proposta P4). */
export type CategoriaResumida = {
  readonly slug: string
  readonly nome: string
  readonly total?: number
}

export type CategoriaDoBlog = CategoriaResumida & {
  readonly introducao: HtmlSeguro
  readonly seo: Seo
}

export type ArtigoResumo = {
  readonly slug: string
  readonly titulo: string
  readonly resumo: string
  readonly categoria: CategoriaResumida
  readonly autor: AutorResumo
  /** "AAAA-MM-DD". */
  readonly publicadoEm: string
  readonly imagem: Imagem
}

export type Artigo = Omit<ArtigoResumo, 'autor'> & {
  readonly autor: Autor
  readonly linhaDeApoio: string | null
  /** T-1801: resumo do texto (2 a 3 frases, texto simples) que a página mostra antes do primeiro H2. */
  readonly resumoDoTexto: string | null
  readonly atualizadoEm: string
  readonly corpo: readonly BlocoDeTexto[]
  readonly produtosRelacionados: readonly ProdutoResumo[]
  readonly relacionados: readonly ArtigoResumo[]
  readonly seo: Seo
}

export type PaginaDeArtigos = {
  readonly itens: readonly ArtigoResumo[]
  readonly pagina: number
  readonly porPagina: number
  readonly total: number
  readonly totalPaginas: number
}

export type PaginaDoBlog = {
  readonly titulo: string
  readonly introducao: HtmlSeguro
  readonly destaque: ArtigoResumo | null
  readonly maisLidos: readonly ArtigoResumo[]
  readonly categorias: readonly CategoriaResumida[]
  readonly autores: readonly AutorResumo[]
  readonly seo: Seo
}

export type ItemDoSitemapDoBlog = {
  readonly tipo: 'artigo' | 'categoria' | 'autor'
  readonly slug: string
  readonly atualizadoEm: string
}

/** Segmentos de `/blog/...` que são páginas: nenhum artigo pode usá-los como slug. */
export const SLUGS_RESERVADOS: readonly string[] = ['categoria', 'autores', 'autor']
