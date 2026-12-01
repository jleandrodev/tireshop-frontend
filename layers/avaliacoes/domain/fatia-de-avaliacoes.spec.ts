import { describe, expect, test } from 'vitest'
import {
  AVALIACOES_NO_CARROSSEL,
  AVALIACOES_POR_VEZ,
  restantes,
  temMais,
} from './fatia-de-avaliacoes'

// T-0704 · REQ-07-04, REQ-07-05: 6 no carrossel, 5 por vez na lista, e quantas restam.

describe('fatia de avaliações', () => {
  test('6 no carrossel e 5 por vez', () => {
    expect(AVALIACOES_NO_CARROSSEL).toBe(6)
    expect(AVALIACOES_POR_VEZ).toBe(5)
  })

  test.each([
    [31, 5, 20],
    [31, 10, 15],
    [31, 25, 0],
    [6, 0, 0],
    [3, 0, 0],
  ])('restantes(%s, %s) é %s', (total, exibidas, esperado) => {
    expect(restantes(total, exibidas)).toBe(esperado)
  })

  test('temMais é verdadeiro com 20 restantes e falso com 0', () => {
    expect(temMais(20)).toBe(true)
    expect(temMais(0)).toBe(false)
  })
})
