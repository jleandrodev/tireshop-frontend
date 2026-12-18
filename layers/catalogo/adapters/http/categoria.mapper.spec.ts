import { describe, expect, test } from 'vitest'
import fixture from '../../../../mocks/fixtures/categoria-pneus-para-carros.json'
import { paraCategoria } from './categoria.mapper'
import { CategoriaSchema, type CategoriaDTO } from './categoria.schema'

// T-1432 · REQ-14-02: a arte da primeira dobra chega ao domínio.

function dto(sobrescritas: Partial<CategoriaDTO> = {}): CategoriaDTO {
  return { ...CategoriaSchema.parse(fixture), ...sobrescritas }
}

describe('paraCategoria, arte', () => {
  test('mapeia a arte do computador, a do celular e o destino', () => {
    const resultado = paraCategoria(dto())

    if (!resultado.ok) throw new Error(JSON.stringify(resultado.erro))
    expect(resultado.valor.arte?.computador.src).toBe('/img/banners/ofertas-aro-l@2x.webp')
    expect(resultado.valor.arte?.celular.largura).toBe(390)
    expect(resultado.valor.arte?.href).toBe('/c/carros-aro-17')
  })

  test('arte sem largura é erro de contrato', () => {
    const base = dto()
    const resultado = paraCategoria(
      dto({ arte: { ...base.arte, celular: { ...base.arte.celular, largura: 0 } } }),
    )

    expect(resultado.ok).toBe(false)
  })
})

describe('paraCategoria, HTML recusado', () => {
  test('o texto de apoio sai e a categoria continua', () => {
    const resultado = paraCategoria(
      dto({ textoApoio: { titulo: 'Guia', html: '<p>oi</p><img src="/img/x.webp">' } }),
    )

    if (!resultado.ok) throw new Error(JSON.stringify(resultado.erro))
    expect(resultado.valor.textoApoio).toBeUndefined()
  })
})
