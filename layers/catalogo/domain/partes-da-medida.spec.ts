import { describe, expect, test } from 'vitest'
import { partesDaMedida } from './partes-da-medida'

// Ajuste do cliente (01/12/2026) · Comparar: Largura, Altura e Aro em filtros separados.
describe('partesDaMedida', () => {
  test('separa "225/45 R17" em largura, altura e aro', () => {
    expect(partesDaMedida('225/45 R17')).toEqual({ largura: '225', altura: '45', aro: '17' })
  })

  test('mantém o aro que não é inteiro ("235/75 R17,5") e aceita espaços e minúsculas', () => {
    expect(partesDaMedida(' 235/75 r17,5 ')).toEqual({ largura: '235', altura: '75', aro: '17,5' })
  })

  test('texto fora do formato é indefinido', () => {
    expect(partesDaMedida('Aro 17')).toBeUndefined()
    expect(partesDaMedida('')).toBeUndefined()
  })
})
