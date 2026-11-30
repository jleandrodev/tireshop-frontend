import { describe, expect, test } from 'vitest'
import { Medida } from './medida'
import { slugDaMedida, slugDoAro } from './slug-de-busca'

// T-0504 · REQ-05-08, REQ-05-11 (docs/domain/catalogo.md): a rota da categoria nunca é montada
// com texto solto — estas duas funções são o único lugar que sabe o formato do slug.

function umaMedida(largura: number, altura: number, aro: string): Medida {
  const resultado = Medida.de({ largura, altura, aro })
  if (!resultado.ok) throw new Error('medida de prova inválida')
  return resultado.valor
}

describe('slugDaMedida', () => {
  test('225/45 R17 vira "225-45-r17"', () => {
    expect(slugDaMedida(umaMedida(225, 45, '17'))).toBe('225-45-r17')
  })
})

describe('slugDoAro', () => {
  test('aro "17" vira "carros-aro-17"', () => {
    expect(slugDoAro('17')).toBe('carros-aro-17')
  })
})
