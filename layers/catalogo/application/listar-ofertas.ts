import { mapear, type Result } from '#layers/shared'
import { CriterioDeListagem, POR_PAGINA_DA_VITRINE } from '../domain/criterio-de-listagem'
import type { ErroDeCatalogo, ProdutoRepository } from '../domain/portas'
import type { ProdutoResumo } from '../domain/produto-resumo'

// T-0902 · REQ-09-04 (docs/domain/catalogo.md): "Ofertas da semana", a vitrine da Home. Quais
// produtos entram é do comercial (vem da API, na ordem de exibição); aqui só o limite da tela —
// nunca mais de 8, mesmo que a porta mande mais. Lista vazia é sucesso (a seção some).
export type ListarOfertas = () => Promise<Result<readonly ProdutoResumo[], ErroDeCatalogo>>

export function criarListarOfertas(produtos: ProdutoRepository): ListarOfertas {
  return async () => {
    const resultado = await produtos.listar(CriterioDeListagem.daVitrine('ofertas'))
    return mapear(resultado, (lista) => lista.itens.slice(0, POR_PAGINA_DA_VITRINE))
  }
}
