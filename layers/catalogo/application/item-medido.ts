import { itemMedido, type ItemMedido } from '#layers/shared'
import type { ProdutoResumo } from '../domain/produto-resumo'

// T-1709 · REQ-17-03 (RF-29): o produto como a medição o descreve. O preço é o à vista, como a API
// mandou.
export function itemDoProduto(produto: ProdutoResumo, quantidade?: number): ItemMedido {
  return itemMedido({
    id: produto.id,
    nome: produto.nome,
    marca: produto.marca?.nome,
    precoEmCentavos: produto.preco?.aVista.valor.centavos,
    quantidade,
  })
}
