import { describe, expect, test } from 'vitest'
import {
  osProdutosDaComparacao,
  um3026ParaComparar,
  um3084ParaComparar,
} from './__fabricas__/comparacao'
import { umProdutoSemEstoque } from './__fabricas__/produto'
import { linhasDaComparacao, type ChaveDaLinha } from './linhas-da-comparacao'

// T-0802 · REQ-08-07, REQ-08-12: as 15 linhas de valor da tabela, na ordem, a partir dos três
// produtos de `produtos-comparar.json` (3084, 3026 e 4223).

function sem(texto: string | undefined): string | undefined {
  return texto?.replace(/\s/g, ' ')
}

function linha(chave: ChaveDaLinha, produtos = osProdutosDaComparacao()) {
  const encontrada = linhasDaComparacao(produtos).find((item) => item.chave === chave)
  if (!encontrada) throw new Error(`linha ${chave} não existe`)
  return encontrada
}

function celula(chave: ChaveDaLinha, id: string, produtos = osProdutosDaComparacao()) {
  const encontrada = linha(chave, produtos).celulas.find((item) => item.produtoId === id)
  if (!encontrada) throw new Error(`célula ${chave}/${id} não existe`)
  return encontrada
}

describe('linhasDaComparacao', () => {
  test('gera as 15 linhas de valor, na ordem do protótipo', () => {
    const linhas = linhasDaComparacao(osProdutosDaComparacao())

    expect(linhas.map((item) => item.rotulo)).toEqual([
      'Preço à vista',
      'Parcelado',
      'Frete',
      'Medida',
      'Índice de carga',
      'Índice de velocidade',
      'Treadwear (durabilidade)',
      'Tração',
      'Temperatura',
      'Construção',
      'Desenho',
      'Run flat',
      'Garantia',
      'Nota dos clientes',
      'Fotos em 360°',
    ])
  })

  test('o critério é menor no preço, maior nos índices, treadwear e nota, e nenhum no resto', () => {
    const linhas = linhasDaComparacao(osProdutosDaComparacao())

    const criterios = Object.fromEntries(linhas.map((item) => [item.chave, item.criterio]))
    expect(criterios).toMatchObject({
      precoAVista: 'menor',
      indiceCarga: 'maior',
      indiceVelocidade: 'maior',
      treadwear: 'maior',
      nota: 'maior',
      parcelado: 'nenhum',
      frete: 'nenhum',
      tracao: 'nenhum',
    })
  })

  test('as células seguem a ordem dos produtos', () => {
    expect(linha('medida').celulas.map((item) => item.produtoId)).toEqual(['3084', '3026', '4223'])
  })

  test('o 3084: "R$ 502,55" à vista; "12x de R$ 44,08 sem juros" e "Total R$ 529,00" no parcelado', () => {
    const aVista = celula('precoAVista', '3084')
    const parcelado = celula('parcelado', '3084')

    expect(sem(aVista.texto)).toBe('R$ 502,55')
    expect(aVista.detalhe).toBe('5% de desconto no Pix, boleto ou 1x no cartão')
    expect(sem(parcelado.texto)).toBe('12x de R$ 44,08 sem juros')
    expect(sem(parcelado.detalhe)).toBe('Total R$ 529,00')
  })

  test('índices: "91: até 615 kg por pneu" e "V: até 240 km/h"', () => {
    expect(celula('indiceCarga', '3084').texto).toBe('91: até 615 kg por pneu')
    expect(celula('indiceVelocidade', '3084').texto).toBe('V: até 240 km/h')
  })

  test('treadwear, tração, temperatura e construção saem de ficha pelo rótulo', () => {
    expect(celula('treadwear', '3084').texto).toBe('320')
    expect(celula('tracao', '3084').texto).toBe('A')
    expect(celula('temperatura', '3084').texto).toBe('A')
    expect(celula('construcao', '3084').texto).toBe('Radial')
    expect(celula('tracao', '4223').texto).toBe('B')
  })

  test('frete, medida, run flat, garantia, nota e 360° do 3084', () => {
    expect(sem(celula('frete', '3084').texto)).toBe(
      'Frete grátis Sul e Sudeste acima de R$ 1.000,00',
    )
    expect(celula('medida', '3084').texto).toBe('225/45 R17')
    expect(celula('runFlat', '3084').texto).toBe('Não')
    expect(celula('garantia', '3084').texto).toBe(
      '5 anos contra defeitos de fabricação, a partir da data de compra',
    )
    expect(celula('nota', '3084')).toMatchObject({ texto: '4,9 de 5', detalhe: '31 avaliações' })
    expect(celula('fotos360', '3084').texto).toBe('Não')
  })

  test('valor ausente vira "—": o desenho do 3026, um índice nulo, ficha sem o rótulo, sem frete', () => {
    const produtos = [
      um3084ParaComparar({
        indiceCarga: undefined,
        ficha: [],
        frete: undefined,
        garantia: undefined,
      }),
      um3026ParaComparar(),
    ]

    expect(celula('desenho', '3026', produtos).texto).toBe('—')
    expect(celula('indiceCarga', '3084', produtos)).toEqual({ produtoId: '3084', texto: '—' })
    expect(celula('treadwear', '3084', produtos)).toEqual({ produtoId: '3084', texto: '—' })
    expect(celula('tracao', '3084', produtos).texto).toBe('—')
    expect(celula('frete', '3084', produtos).texto).toBe('—')
    expect(celula('garantia', '3084', produtos).texto).toBe('—')
  })

  test('produto sem estoque tem "—" em preço à vista e em parcelado, sem valor', () => {
    const produtos = [um3084ParaComparar(), umProdutoSemEstoque()]

    expect(celula('precoAVista', '4360', produtos)).toEqual({ produtoId: '4360', texto: '—' })
    expect(celula('parcelado', '4360', produtos)).toEqual({ produtoId: '4360', texto: '—' })
  })

  test('produto sem avaliação tem "—" na nota, sem valor', () => {
    const produtos = [um3084ParaComparar({ nota: undefined, totalAvaliacoes: undefined })]

    expect(celula('nota', '3084', produtos)).toEqual({ produtoId: '3084', texto: '—' })
  })

  test('treadwear que não é número fica como texto, sem valor para comparar', () => {
    const produtos = [um3084ParaComparar({ ficha: [{ rotulo: 'Treadwear', valor: 'n/d' }] })]

    expect(celula('treadwear', '3084', produtos)).toEqual({ produtoId: '3084', texto: 'n/d' })
  })

  test('nas linhas comparáveis, a célula traz o número: 50255 centavos, 615 kg, 240 km/h, 320 e 4,9', () => {
    expect(celula('precoAVista', '3084').valor).toBe(50255)
    expect(celula('indiceCarga', '3084').valor).toBe(615)
    expect(celula('indiceVelocidade', '3084').valor).toBe(240)
    expect(celula('treadwear', '3084').valor).toBe(320)
    expect(celula('nota', '3084').valor).toBe(4.9)
    expect(celula('medida', '3084').valor).toBeUndefined()
  })
})
