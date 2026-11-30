import { describe, expect, test } from 'vitest'
import { lerFixtureJson } from './mock'
import { montarOpcoesDeVeiculo, type VeiculoBase } from './mock-busca'

// T-0506 · REQ-05-12, REQ-05-13: a lógica pura (mesmo padrão de `mock-catalogo.ts`, T-0311) —
// lê `mocks/fixtures/busca-veiculos.json` de verdade. Só a Hyundai tem dado de verdade no mock
// (REQ-05-12, "fabricante sem dados no mock devolve modelos: [], com o aviso").

async function dados(): Promise<VeiculoBase> {
  return (await lerFixtureJson('busca-veiculos')) as VeiculoBase
}

describe('montarOpcoesDeVeiculo', () => {
  test('sem fabricante, devolve os fabricantes com modelos: [] e versoes: []', async () => {
    const base = await dados()

    const resultado = montarOpcoesDeVeiculo(base, {})

    expect(resultado.fabricantes).toEqual(base.fabricantes)
    expect(resultado.modelos).toEqual([])
    expect(resultado.versoes).toEqual([])
    expect(resultado.aviso).toBe(base.aviso)
    expect(resultado.ilustrativo).toBe(true)
  })

  test('com fabricante=Hyundai, devolve também os 7 modelos', async () => {
    const base = await dados()

    const resultado = montarOpcoesDeVeiculo(base, { fabricante: 'Hyundai' })

    expect(resultado.modelos).toHaveLength(7)
    expect(resultado.modelos).toEqual(base.modelos)
    expect(resultado.versoes).toEqual([])
  })

  test('com fabricante=Hyundai e modelo=i30, devolve a versão com a medida 225/45 R17', async () => {
    const base = await dados()

    const resultado = montarOpcoesDeVeiculo(base, { fabricante: 'Hyundai', modelo: 'i30' })

    expect(resultado.versoes).toHaveLength(1)
    expect(resultado.versoes[0]!.versao).toBe('1.8')
    expect(resultado.versoes[0]!.ano).toBe('2014 a 2017')
    expect(resultado.versoes[0]!.medidas[0]!.rotulo).toBe('225/45 R17')
  })

  test('fabricante sem dados no mock devolve modelos: [], com o aviso', async () => {
    const base = await dados()

    const resultado = montarOpcoesDeVeiculo(base, { fabricante: 'Toyota' })

    expect(resultado.fabricantes).toContain('Toyota')
    expect(resultado.modelos).toEqual([])
    expect(resultado.versoes).toEqual([])
    expect(resultado.aviso).toBe(base.aviso)
  })

  test('modelo que não é i30 (mesmo com fabricante=Hyundai) devolve versoes: []', async () => {
    const base = await dados()

    const resultado = montarOpcoesDeVeiculo(base, { fabricante: 'Hyundai', modelo: 'Elantra' })

    expect(resultado.versoes).toEqual([])
  })
})

describe('integridade de busca-medidas.json', () => {
  test('toda medida de arosPorMedida tem a largura em larguras e a altura em alturasPorLargura', async () => {
    const medidas = (await lerFixtureJson('busca-medidas')) as {
      larguras: readonly number[]
      alturasPorLargura: Record<string, readonly number[]>
      arosPorMedida: Record<string, readonly string[]>
    }

    for (const chave of Object.keys(medidas.arosPorMedida)) {
      const [larguraTexto, alturaTexto] = chave.split('/')
      expect(medidas.larguras, `largura de "${chave}"`).toContain(Number(larguraTexto))
      expect(medidas.alturasPorLargura[larguraTexto!], `altura de "${chave}"`).toContain(
        Number(alturaTexto),
      )
    }
  })
})
