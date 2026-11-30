import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { Medida } from './medida'
import { OpcoesDeMedida } from './opcoes-de-medida'

// T-0501 · REQ-05-02, REQ-05-04 (docs/domain/catalogo.md): a cascata largura → altura → aro que
// a busca por medida usa — testada contra `mocks/fixtures/busca-medidas.json` de verdade, pelos
// mesmos números que o adaptador (T-05xx) vai receber da API.

const raiz = join(import.meta.dirname, '..', '..', '..')
const bruto = JSON.parse(
  readFileSync(join(raiz, 'mocks', 'fixtures', 'busca-medidas.json'), 'utf8'),
) as {
  larguras: readonly number[]
  alturasPorLargura: Record<string, readonly number[]>
  arosPorMedida: Record<string, readonly string[]>
  aros: readonly string[]
}

function opcoes(): OpcoesDeMedida {
  return OpcoesDeMedida.de(bruto)
}

describe('OpcoesDeMedida', () => {
  test('larguras() devolve as 10 larguras em ordem crescente, de 175 a 265', () => {
    const larguras = opcoes().larguras()

    expect(larguras).toHaveLength(10)
    expect(larguras[0]).toBe(175)
    expect(larguras.at(-1)).toBe(265)
    expect(larguras).toEqual([...larguras].sort((a, b) => a - b))
  })

  test('alturasDe(225) devolve 45, 50, 55, 65 e 75', () => {
    expect(opcoes().alturasDe(225)).toEqual([45, 50, 55, 65, 75])
  })

  test('arosDe(225, 45) devolve 17 e 18', () => {
    expect(opcoes().arosDe(225, 45)).toEqual(['17', '18'])
  })

  test('alturasDe(999) e arosDe(225, 99) devolvem lista vazia, sem erro', () => {
    expect(opcoes().alturasDe(999)).toEqual([])
    expect(opcoes().arosDe(225, 99)).toEqual([])
  })

  test('aros() devolve os 7 aros da aba "Por aro", de 14 a 20', () => {
    const aros = opcoes().aros()

    expect(aros).toHaveLength(7)
    expect(aros[0]).toBe('14')
    expect(aros.at(-1)).toBe('20')
  })

  test('medidasDoAro("17") devolve as 10 combinações que têm aro 17, começando em 205/50', () => {
    const medidas = opcoes().medidasDoAro('17')

    expect(medidas).toHaveLength(10)
    expect(medidas[0]!.largura).toBe(205)
    expect(medidas[0]!.altura).toBe(50)
    for (const medida of medidas) {
      expect(opcoes().arosDe(medida.largura, medida.altura)).toContain('17')
    }
  })

  test('existe(medida) é verdadeiro para 225/45 R17 e falso para 225/45 R99', () => {
    const base = opcoes()

    function umaMedida(aro: string): Medida {
      const resultado = Medida.de({ largura: 225, altura: 45, aro })
      if (!resultado.ok) throw new Error('medida de prova inválida')
      return resultado.valor
    }

    expect(base.existe(umaMedida('17'))).toBe(true)
    expect(base.existe(umaMedida('99'))).toBe(false)
  })
})
