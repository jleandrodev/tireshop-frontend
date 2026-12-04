import { describe, expect, test } from 'vitest'
import { comercio, itemMedido, MEDIDOR_NULO } from './medicao'

// T-1703 · REQ-17-03

describe('itemMedido', () => {
  test('o preço vai em reais, e o que falta não vira campo vazio', () => {
    expect(itemMedido({ id: '3084', nome: 'Pneu', precoEmCentavos: 45990 })).toEqual({
      item_id: '3084',
      item_name: 'Pneu',
      price: 459.9,
    })
    expect(
      itemMedido({ id: '1', nome: 'P', marca: 'Hankook', categoria: 'carros', quantidade: 2 }),
    ).toEqual({
      item_id: '1',
      item_name: 'P',
      item_brand: 'Hankook',
      item_category: 'carros',
      quantity: 2,
    })
  })
})

describe('comercio', () => {
  test('o valor é a soma em centavos, sem erro de arredondamento', () => {
    const itens = [
      itemMedido({ id: '1', nome: 'a', precoEmCentavos: 10, quantidade: 3 }),
      itemMedido({ id: '2', nome: 'b', precoEmCentavos: 20 }),
      itemMedido({ id: '3', nome: 'c' }),
    ]

    expect(comercio(itens)).toEqual({ currency: 'BRL', value: 0.5, items: itens })
  })
})

test('o medidor nulo aceita qualquer evento sem fazer nada', () => {
  expect(MEDIDOR_NULO.registrar({ nome: 'search', search_term: 'x' })).toBeUndefined()
})
