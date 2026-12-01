import { describe, expect, test } from 'vitest'
import { Cep } from './cep'

// T-0405 · REQ-04-09 (RNF-08): valida, formata e não se deixa guardar.

describe('Cep.criar', () => {
  test('"80010000" e "80010-000" dão o mesmo CEP, com formatado "80010-000"', () => {
    const semTraco = Cep.criar('80010000')
    const comTraco = Cep.criar('80010-000')

    if (!semTraco.ok || !comTraco.ok) throw new Error('esperava sucesso')
    expect(semTraco.valor.digitos).toBe(comTraco.valor.digitos)
    expect(semTraco.valor.formatado).toBe('80010-000')
    expect(comTraco.valor.formatado).toBe('80010-000')
  })

  test.each([['8001'], ['800100000'], ['']])(
    'recusa %p com CepInvalido e a mensagem "Digite o CEP completo, com 8 números."',
    (texto) => {
      const resultado = Cep.criar(texto)

      expect(resultado).toEqual({
        ok: false,
        erro: { tipo: 'CepInvalido', mensagem: 'Digite o CEP completo, com 8 números.' },
      })
    },
  )

  test('ignora espaços e pontos', () => {
    const resultado = Cep.criar(' 80.010 000 ')

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.formatado).toBe('80010-000')
  })

  test('recusa letras', () => {
    expect(Cep.criar('8001a000').ok).toBe(false)
  })
})

describe('Cep.mascarar (para o campo, enquanto digita)', () => {
  test.each([
    ['80010', '80010'],
    ['800100', '80010-0'],
    ['80010000', '80010-000'],
    ['80010-0009', '80010-000'],
    ['8a0b0', '800'],
  ])('%p vira %p', (texto, esperado) => {
    expect(Cep.mascarar(texto)).toBe(esperado)
  })
})

describe('Cep: proteção contra persistência acidental', () => {
  test('JSON.stringify(cep) não expõe o valor', () => {
    const resultado = Cep.criar('80010000')
    if (!resultado.ok) throw new Error('esperava sucesso')

    expect(JSON.stringify(resultado.valor)).not.toContain('80010')
    expect(JSON.stringify({ cep: resultado.valor })).not.toContain('80010')
    expect(String(resultado.valor)).not.toContain('80010')
  })
})
