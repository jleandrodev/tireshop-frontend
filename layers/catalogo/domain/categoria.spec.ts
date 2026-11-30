import { Slug } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { abaInicialDaBusca, filtroInicial, type Categoria } from './categoria'

// T-0307 · REQ-03-01, REQ-03-16 (docs/domain/catalogo.md): a aba inicial da busca por pneu, nas
// categorias que já pré-selecionam a medida ou o aro.

function umaCategoria(tipo: Categoria['tipo'], slug = 'pneus-para-carros'): Categoria {
  const resultado = Slug.de(slug)
  if (!resultado.ok) throw new Error('slug de prova inválido')
  return {
    slug: resultado.valor,
    tipo,
    titulo: 'Pneus para carros',
    migalhas: [],
    seo: { titulo: 'Pneus para carros | TireShop', descricao: 'desc' },
    faq: [],
  }
}

describe('abaInicialDaBusca', () => {
  test('é medida na categoria de medida', () => {
    expect(abaInicialDaBusca(umaCategoria('medida'))).toBe('medida')
  })

  test('é aro na categoria de aro', () => {
    expect(abaInicialDaBusca(umaCategoria('aro'))).toBe('aro')
  })

  test('é medida na categoria de departamento ou de marca (padrão)', () => {
    expect(abaInicialDaBusca(umaCategoria('departamento'))).toBe('medida')
    expect(abaInicialDaBusca(umaCategoria('marca'))).toBe('medida')
  })
})

// T-0512 · REQ-05-08, REQ-05-09 (docs/domain/catalogo.md): a medida ou o aro pré-selecionado vem
// do próprio slug — `225-45-r17` (o mesmo formato de `slugDaMedida`, T-0504) ou `carros-aro-17`
// (`slugDoAro`) — sem precisar de um campo novo no contrato da API.
describe('filtroInicial', () => {
  test('categoria de medida (slug "225-45-r17") devolve largura, altura e aro', () => {
    expect(filtroInicial(umaCategoria('medida', '225-45-r17'))).toEqual({
      largura: 225,
      altura: 45,
      aro: '17',
    })
  })

  test('categoria de aro (slug "carros-aro-17") devolve só o aro', () => {
    expect(filtroInicial(umaCategoria('aro', 'carros-aro-17'))).toEqual({ aro: '17' })
  })

  test('departamento ou marca não pré-selecionam nada', () => {
    expect(filtroInicial(umaCategoria('departamento'))).toBeUndefined()
    expect(filtroInicial(umaCategoria('marca'))).toBeUndefined()
  })
})
