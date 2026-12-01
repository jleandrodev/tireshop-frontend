import { describe, expect, test } from 'vitest'
import {
  NOME_DO_4223,
  osProdutosDaComparacao,
  um3026ParaComparar,
  um3084ParaComparar,
  um4223ParaComparar,
} from './__fabricas__/comparacao'
import { umProdutoSemEstoque } from './__fabricas__/produto'
import { resumoDaComparacao } from './resumo-da-comparacao'

// T-0804 · REQ-08-13: os três destaques do "Qual escolher?", com a regra do protótipo (D5).

function destaque(tipo: string, produtos = osProdutosDaComparacao()) {
  return resumoDaComparacao(produtos).destaques.find((item) => item.tipo === tipo)
}

describe('resumoDaComparacao', () => {
  test('"Menor preço" aponta o 4223, com "R$ 445,55 à vista"', () => {
    const menor = destaque('menorPreco')

    expect(menor).toMatchObject({ rotulo: 'Menor preço:', produtoId: '4223', nome: NOME_DO_4223 })
    expect(menor?.valor.replace(/\s/g, ' ')).toBe('R$ 445,55 à vista')
  })

  test('"Melhor avaliado" aponta o 3084, com "4,9 de 5"', () => {
    expect(destaque('melhorAvaliado')).toMatchObject({
      rotulo: 'Melhor avaliado:',
      produtoId: '3084',
      valor: '4,9 de 5',
    })
  })

  test('"Maior índice de carga" com empate aponta o primeiro da ordem escolhida, com "até 615 kg"', () => {
    expect(destaque('maiorIndiceDeCarga')).toMatchObject({
      rotulo: 'Maior índice de carga:',
      produtoId: '3084',
      valor: 'até 615 kg',
    })
    const outraOrdem = [um4223ParaComparar(), um3084ParaComparar(), um3026ParaComparar()]
    expect(destaque('maiorIndiceDeCarga', outraOrdem)?.produtoId).toBe('4223')
  })

  test('os destaques vêm na ordem: menor preço, melhor avaliado, maior índice de carga', () => {
    expect(resumoDaComparacao(osProdutosDaComparacao()).destaques.map((item) => item.tipo)).toEqual(
      ['menorPreco', 'melhorAvaliado', 'maiorIndiceDeCarga'],
    )
  })

  test('produto sem estoque não concorre ao menor preço', () => {
    const produtos = [um3084ParaComparar(), umProdutoSemEstoque()]

    expect(destaque('menorPreco', produtos)?.produtoId).toBe('3084')
  })

  test('produto sem avaliação não concorre ao melhor avaliado', () => {
    const produtos = [
      um3026ParaComparar(),
      um3084ParaComparar({ nota: 5, totalAvaliacoes: 0 }),
      um4223ParaComparar({ nota: undefined, totalAvaliacoes: undefined }),
    ]

    expect(destaque('melhorAvaliado', produtos)?.produtoId).toBe('3026')
  })

  test('sem nenhum candidato, o destaque não aparece', () => {
    const produtos = [
      umProdutoSemEstoque({ indiceCarga: undefined, nota: undefined }),
      umProdutoSemEstoque({ id: '4361', indiceCarga: undefined, nota: undefined }),
    ]

    expect(resumoDaComparacao(produtos).destaques).toEqual([])
  })

  test('com menos de 2 produtos, o resumo é vazio', () => {
    expect(resumoDaComparacao([um3084ParaComparar()]).destaques).toEqual([])
    expect(resumoDaComparacao([]).destaques).toEqual([])
  })

  test('o resumo vem marcado como ilustrativo', () => {
    expect(resumoDaComparacao(osProdutosDaComparacao()).ilustrativo).toBe(true)
    expect(resumoDaComparacao([]).ilustrativo).toBe(true)
  })
})
