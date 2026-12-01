import { describe, expect, test } from 'vitest'
import { Nota } from './nota'

// T-0701 · REQ-07-01: a nota vai de 1 a 5, com uma casa decimal, e sabe virar estrelas.

function nota(valor: number): Nota {
  const resultado = Nota.criar(valor)
  if (!resultado.ok) throw new Error(`nota de prova inválida: ${valor}`)
  return resultado.valor
}

describe('Nota', () => {
  test.each([4.9, 5, 1])('cria %s', (valor) => {
    expect(Nota.criar(valor)).toEqual({ ok: true, valor: expect.any(Nota) })
    expect(nota(valor).valor).toBe(valor)
  })

  test.each([0, 5.1, 0.9, -1])('recusa %s com NotaInvalida', (valor) => {
    const resultado = Nota.criar(valor)

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('NotaInvalida')
  })

  test.each([Number.NaN, Number.POSITIVE_INFINITY, '4,9' as unknown as number])(
    'recusa valor que não é número (%s)',
    (valor) => {
      const resultado = Nota.criar(valor)

      expect(resultado.ok).toBe(false)
      if (resultado.ok) throw new Error('esperava falha')
      expect(resultado.erro.tipo).toBe('NotaInvalida')
    },
  )

  test('guarda uma casa decimal: 4,86 vira 4,9', () => {
    expect(nota(4.86).valor).toBe(4.9)
  })

  test('formatada devolve "4,9" (vírgula) e "5,0" para 5', () => {
    expect(nota(4.9).formatada).toBe('4,9')
    expect(nota(5).formatada).toBe('5,0')
  })

  test.each([
    [4.9, 5],
    [4.4, 4],
    [4.5, 5],
    [1, 1],
  ])('estrelasCheias() de %s dá %s', (valor, cheias) => {
    expect(nota(valor).estrelasCheias()).toBe(cheias)
  })

  test('eInteira() é verdadeiro para 5 e falso para 4,5', () => {
    expect(nota(5).eInteira()).toBe(true)
    expect(nota(4.5).eInteira()).toBe(false)
  })

  test('duas notas com o mesmo valor são iguais', () => {
    expect(nota(4.9).igualA(nota(4.9))).toBe(true)
    expect(nota(4.86).igualA(nota(4.9))).toBe(true)
    expect(nota(4.9).igualA(nota(4.8))).toBe(false)
  })

  test('é imutável', () => {
    const valor = nota(4.9)

    expect(Object.isFrozen(valor)).toBe(true)
  })
})
