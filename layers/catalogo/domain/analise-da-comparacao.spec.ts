import { describe, expect, test } from 'vitest'
import {
  AVISO_DE_MEDIDAS_DIFERENTES,
  linhasIguais,
  medidasDiferentes,
  melhorPorLinha,
} from './analise-da-comparacao'
import {
  osProdutosDaComparacao,
  um3026ParaComparar,
  um3084ParaComparar,
  um4223ParaComparar,
  umProdutoDeOutraMedida,
} from './__fabricas__/comparacao'
import { umProdutoSemEstoque } from './__fabricas__/produto'
import { linhasDaComparacao } from './linhas-da-comparacao'

// T-0803 · REQ-08-08, REQ-08-09, REQ-08-10: melhor valor por linha, linhas iguais e medidas
// diferentes, sobre as linhas da T-0802 (3084, 3026 e 4223 de `produtos-comparar.json`).

function melhores(produtos = osProdutosDaComparacao()) {
  return melhorPorLinha(linhasDaComparacao(produtos))
}

describe('melhorPorLinha', () => {
  test('em "Preço à vista", o melhor é o 4223 (R$ 445,55, o menor)', () => {
    expect(melhores().get('precoAVista')).toEqual(new Set(['4223']))
  })

  test('em "Índice de velocidade", os melhores são 3026 e 4223 (empate em 270 km/h)', () => {
    expect(melhores().get('indiceVelocidade')).toEqual(new Set(['3026', '4223']))
  })

  test('em "Treadwear", o melhor é o 3026 (380); em "Nota dos clientes", o 3084 (4,9)', () => {
    expect(melhores().get('treadwear')).toEqual(new Set(['3026']))
    expect(melhores().get('nota')).toEqual(new Set(['3084']))
  })

  test('em "Índice de carga" (615 kg nos três), ninguém é o melhor', () => {
    expect(melhores().has('indiceCarga')).toBe(false)
  })

  test('linha sem critério nunca tem melhor', () => {
    expect(melhores().has('parcelado')).toBe(false)
    expect(melhores().has('medida')).toBe(false)
  })

  test('célula sem valor ("—") nunca é a melhor e não derruba a conta', () => {
    const produtos = [
      umProdutoSemEstoque(),
      um3084ParaComparar({ ficha: [] }),
      um3026ParaComparar(),
      um4223ParaComparar(),
    ]

    const resultado = melhores(produtos)

    expect(resultado.get('precoAVista')).toEqual(new Set(['4223']))
    expect(resultado.get('treadwear')).toEqual(new Set(['3026']))
  })

  test('com um só valor na linha, ninguém é o melhor; sem valor nenhum, também não', () => {
    const produtos = [um3084ParaComparar(), umProdutoSemEstoque({ nota: undefined })]

    expect(melhores(produtos).has('precoAVista')).toBe(false)
    expect(
      melhores([
        um3084ParaComparar({ indiceCarga: undefined }),
        um3026ParaComparar({ indiceCarga: undefined }),
      ]).has('indiceCarga'),
    ).toBe(false)
  })
})

describe('linhasIguais', () => {
  test('marca frete, medida, índice de carga, construção, run flat, garantia e fotos em 360°, e não marca o preço', () => {
    const iguais = linhasIguais(linhasDaComparacao(osProdutosDaComparacao()))

    expect([...iguais]).toEqual([
      'frete',
      'medida',
      'indiceCarga',
      'construcao',
      'runFlat',
      'garantia',
      'fotos360',
    ])
    expect(iguais.has('precoAVista')).toBe(false)
  })

  test('com um produto só, nenhuma linha é "igual"', () => {
    expect(linhasIguais(linhasDaComparacao([um3084ParaComparar()])).size).toBe(0)
  })
})

describe('medidasDiferentes', () => {
  test('é falso para os três de 225/45 R17 e verdadeiro ao trocar um por um 205/55 R17', () => {
    expect(medidasDiferentes(linhasDaComparacao(osProdutosDaComparacao()))).toBe(false)
    expect(
      medidasDiferentes(
        linhasDaComparacao([um3084ParaComparar(), um3026ParaComparar(), umProdutoDeOutraMedida()]),
      ),
    ).toBe(true)
  })

  test('sem a linha de medida, não avisa', () => {
    expect(medidasDiferentes([])).toBe(false)
  })

  test('o texto do aviso é uma constante do domínio', () => {
    expect(AVISO_DE_MEDIDAS_DIFERENTES).toBe(
      'Atenção: são medidas diferentes. Compare só pneus que servem no mesmo veículo.',
    )
  })
})
