import { describe, expect, test } from 'vitest'
import { umProdutoResumo } from '../domain/__fabricas__/produto'
import { itemDoProduto } from './item-medido'

// T-1709 · REQ-17-03

describe('itemDoProduto', () => {
  test('leva código, nome, marca, preço à vista em reais e quantidade', () => {
    const produto = umProdutoResumo({ marca: { slug: 'hankook', nome: 'Hankook' } })

    expect(itemDoProduto(produto, 4)).toEqual({
      item_id: produto.id,
      item_name: produto.nome,
      item_brand: 'Hankook',
      price: produto.preco!.aVista.valor.centavos / 100,
      quantity: 4,
    })
  })
})
