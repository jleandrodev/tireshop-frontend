import { inject, type InjectionKey } from 'vue'
import type { Result, Slug } from '#layers/shared'
import { listarProdutos as listarProdutosCasoDeUso } from '../../application/listar-produtos'
import { obterCategoria as obterCategoriaCasoDeUso } from '../../application/obter-categoria'
import type { Categoria } from '../../domain/categoria'
import type { CriterioDeListagem } from '../../domain/criterio-de-listagem'
import type {
  CategoriaNaoEncontrada,
  CategoriaRepository,
  ErroDeCatalogo,
  ListaDeProdutos,
  ProdutoRepository,
} from '../../domain/portas'

// T-0312 · REQ-03-07 (ADR 0002, ADR 0007): `ProdutoRepository`/`CategoriaRepository` nascem num
// lugar só (app/plugins/10.catalogo.ts) e chegam aqui por injeção — nunca por
// `criarHttpProdutoRepository`/`criarHttpCategoriaRepository` direto num composable de tela.
export const SIMBOLO_PRODUTO_REPOSITORY: InjectionKey<ProdutoRepository> =
  Symbol('produtoRepository')
export const SIMBOLO_CATEGORIA_REPOSITORY: InjectionKey<CategoriaRepository> =
  Symbol('categoriaRepository')

export function useCatalogo(): {
  listarProdutos: (criterio: CriterioDeListagem) => Promise<Result<ListaDeProdutos, ErroDeCatalogo>>
  obterCategoria: (
    slug: Slug,
  ) => Promise<Result<Categoria, CategoriaNaoEncontrada | ErroDeCatalogo>>
} {
  const produtoRepository = inject(SIMBOLO_PRODUTO_REPOSITORY)
  const categoriaRepository = inject(SIMBOLO_CATEGORIA_REPOSITORY)
  if (!produtoRepository || !categoriaRepository) {
    throw new Error(
      'useCatalogo: nenhum ProdutoRepository/CategoriaRepository foi fornecido (ver app/plugins/10.catalogo.ts)',
    )
  }

  return {
    listarProdutos: (criterio) => listarProdutosCasoDeUso(produtoRepository, criterio),
    obterCategoria: (slug) => obterCategoriaCasoDeUso(categoriaRepository, slug),
  }
}
