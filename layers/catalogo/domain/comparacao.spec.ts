import { describe, expect, test } from 'vitest'
import { Comparacao, MAXIMO_DA_COMPARACAO, MINIMO_DA_COMPARACAO } from './comparacao'

// T-0801 · REQ-08-01, REQ-08-02: de 2 a 4 pneus, sem repetir, e o caminho de ida e volta da URL.

function comIds(...ids: string[]): Comparacao {
  let comparacao = Comparacao.vazia()
  for (const id of ids) {
    const resultado = comparacao.adicionar(id)
    if (!resultado.ok) throw new Error('esperava caber')
    comparacao = resultado.valor
  }
  return comparacao
}

describe('Comparacao', () => {
  test('os limites são constantes com nome: no máximo 4, comparável a partir de 2', () => {
    expect(MAXIMO_DA_COMPARACAO).toBe(4)
    expect(MINIMO_DA_COMPARACAO).toBe(2)
  })

  test('começa vazia; podeComparar() é falso com 0 e com 1, e verdadeiro com 2', () => {
    const vazia = Comparacao.vazia()
    expect(vazia.ids).toEqual([])
    expect(vazia.tamanho).toBe(0)
    expect(vazia.podeComparar()).toBe(false)
    expect(comIds('3084').podeComparar()).toBe(false)
    expect(comIds('3084', '3026').podeComparar()).toBe(true)
  })

  test("adicionar('3084') duas vezes mantém um só", () => {
    const comparacao = comIds('3084', '3084')

    expect(comparacao.ids).toEqual(['3084'])
  })

  test('com 4 pneus, estaCheia() é verdadeiro e adicionar devolve ComparacaoCheia', () => {
    const cheia = comIds('3084', '3026', '4223', '3343')

    expect(cheia.estaCheia()).toBe(true)
    expect(comIds('3084', '3026', '4223').estaCheia()).toBe(false)
    expect(cheia.adicionar('2216')).toEqual({
      ok: false,
      erro: { tipo: 'ComparacaoCheia', maximo: 4 },
    })
  })

  test('cheia, adicionar um que já está não é erro', () => {
    const cheia = comIds('3084', '3026', '4223', '3343')

    const resultado = cheia.adicionar('3026')

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.ids).toEqual(['3084', '3026', '4223', '3343'])
  })

  test("remover('3026') mantém a ordem dos outros; limpar() esvazia", () => {
    const comparacao = comIds('3084', '3026', '4223')

    expect(comparacao.remover('3026').ids).toEqual(['3084', '4223'])
    expect(comparacao.remover('9999').ids).toEqual(['3084', '3026', '4223'])
    expect(comparacao.limpar().ids).toEqual([])
  })

  test("contem('3084') diz se o pneu está escolhido", () => {
    const comparacao = comIds('3084')

    expect(comparacao.contem('3084')).toBe(true)
    expect(comparacao.contem('3026')).toBe(false)
  })

  test("deTexto('3084,3026,3084, ,4223,1,2') vira 3084, 3026, 4223 e 1", () => {
    expect(Comparacao.deTexto('3084,3026,3084, ,4223,1,2').ids).toEqual([
      '3084',
      '3026',
      '4223',
      '1',
    ])
    expect(Comparacao.deTexto('').ids).toEqual([])
    expect(Comparacao.de([' 3084 ', '3084']).ids).toEqual(['3084'])
  })

  test('paraTexto() devolve "3084,3026,4223"; vazia devolve texto vazio', () => {
    expect(comIds('3084', '3026', '4223').paraTexto()).toBe('3084,3026,4223')
    expect(Comparacao.vazia().paraTexto()).toBe('')
  })

  test('cada operação devolve uma nova Comparacao (imutável)', () => {
    const original = comIds('3084', '3026')

    const adicionada = original.adicionar('4223')
    const removida = original.remover('3084')
    const limpa = original.limpar()

    if (!adicionada.ok) throw new Error('esperava sucesso')
    expect(adicionada.valor).not.toBe(original)
    expect(removida).not.toBe(original)
    expect(limpa).not.toBe(original)
    expect(original.ids).toEqual(['3084', '3026'])
    expect(Object.isFrozen(original)).toBe(true)
    expect(Object.isFrozen(original.ids)).toBe(true)
  })
})
