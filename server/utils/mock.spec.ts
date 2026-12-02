import { describe, expect, test } from 'vitest'
import { cabecalhosDeCors } from './mock'

// T-1312 · REQ-13-11: o mock como backend falso em outra origem responde CORS com credenciais,
// só para as origens permitidas.

describe('cabecalhosDeCors', () => {
  test('origem permitida: devolve a própria origem, com credenciais e Vary', () => {
    const cabecalhos = cabecalhosDeCors('http://localhost:3000', 'http://localhost:3000')

    expect(cabecalhos).toMatchObject({
      'access-control-allow-origin': 'http://localhost:3000',
      'access-control-allow-credentials': 'true',
      vary: 'Origin',
    })
    expect(cabecalhos?.['access-control-allow-methods']).toContain('PATCH')
    expect(cabecalhos?.['access-control-allow-headers']).toContain('content-type')
  })

  test('aceita uma lista separada por vírgula', () => {
    expect(
      cabecalhosDeCors('https://b.exemplo', 'https://a.exemplo, https://b.exemplo'),
    ).toBeDefined()
  })

  test('origem fora da lista, sem origem ou sem lista (o padrão): nenhum cabeçalho', () => {
    expect(cabecalhosDeCors('https://outro.exemplo', 'http://localhost:3000')).toBeUndefined()
    expect(cabecalhosDeCors(undefined, 'http://localhost:3000')).toBeUndefined()
    expect(cabecalhosDeCors('http://localhost:3000', undefined)).toBeUndefined()
  })

  test('nunca responde "*" (credenciais exigem a origem exata)', () => {
    expect(cabecalhosDeCors('*', '*')?.['access-control-allow-origin']).not.toBe('*')
  })
})
