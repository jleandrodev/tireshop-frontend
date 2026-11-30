import type { HtmlSeguro, Migalha, Slug } from '#layers/shared'

// T-0307/T-0310/T-0316 · REQ-03-01, REQ-03-16 (docs/domain/catalogo.md): a categoria
// (departamento, aro, medida ou marca) que abre a listagem. Tipo passivo, mesmo padrão de
// `ProdutoResumo` — sem invariante própria (o `slug` já vem validado). `titulo` e `migalhas`
// entraram na T-0316, para o topo da página; arte, busca pré-preenchida, FAQ e SEO continuam
// fora até a tela que os precisar.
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

export type Categoria = {
  readonly slug: Slug
  readonly tipo: TipoDeCategoria
  readonly titulo: string
  readonly migalhas: readonly Migalha[]
  readonly departamento?: DepartamentoDaCategoria
  readonly textoApoio?: TextoDeApoioDaCategoria
}

/** A categoria de medida pré-seleciona a medida; a de aro, o aro; as demais partem de medida. */
export function abaInicialDaBusca(categoria: Categoria): 'medida' | 'aro' {
  return categoria.tipo === 'aro' ? 'aro' : 'medida'
}
