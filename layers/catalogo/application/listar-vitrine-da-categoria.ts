import { mapear, type Result } from '#layers/shared'
import { CriterioDeListagem, POR_PAGINA_DA_VITRINE } from '../domain/criterio-de-listagem'
import type { ErroDeCatalogo, ProdutoRepository } from '../domain/portas'
import type { ProdutoResumo } from '../domain/produto-resumo'

// T-2107 · REQ-21-07 (docs/domain/catalogo.md): a vitrine de uma landing page — os primeiros
// produtos de uma categoria, na ordem padrão da listagem, no tamanho da vitrine da Home (8). Quem
// escolhe a categoria é o conteúdo da página; aqui só o critério e o limite.
export type ListarVitrineDaCategoria = (
  categoria: string,
) => Promise<Result<readonly ProdutoResumo[], ErroDeCatalogo>>

export function criarListarVitrineDaCategoria(
  produtos: ProdutoRepository,
): ListarVitrineDaCategoria {
  return async (categoria) => {
    const resultado = await produtos.listar(
      CriterioDeListagem.inicial(categoria, POR_PAGINA_DA_VITRINE),
    )
    return mapear(resultado, (lista) => lista.itens.slice(0, POR_PAGINA_DA_VITRINE))
  }
}
