import { describe, expect, test } from 'vitest'
import { Giro360, PIXELS_POR_QUADRO } from './giro-360'

// T-0402 · REQ-04-03 (RT45): a conta do giro, sem DOM — arraste e setas viram "qual quadro".

function quadros(total: number): string[] {
  return Array.from({ length: total }, (_, i) => `/img/360/${i + 1}.webp`)
}

function umGiro(total = 12): Giro360 {
  const resultado = Giro360.de({ quadros: quadros(total), largura: 480, altura: 320 })
  if (!resultado.ok) throw new Error(resultado.erro.motivo)
  return resultado.valor
}

describe('Giro360.de', () => {
  test.each([12, 24, 36])('aceita %d quadros', (total) => {
    expect(Giro360.de({ quadros: quadros(total), largura: 480, altura: 320 }).ok).toBe(true)
  })

  test.each([0, 2, 11, 37])('recusa %d quadros com GiroInvalido', (total) => {
    const resultado = Giro360.de({ quadros: quadros(total), largura: 480, altura: 320 })

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('GiroInvalido')
  })

  test('recusa largura ou altura sem valor positivo', () => {
    expect(Giro360.de({ quadros: quadros(12), largura: 0, altura: 320 }).ok).toBe(false)
    expect(Giro360.de({ quadros: quadros(12), largura: 480, altura: -1 }).ok).toBe(false)
  })

  test('começa no quadro 0', () => {
    const giro = umGiro()

    expect(giro.atual).toBe(0)
    expect(giro.quadroAtual).toBe('/img/360/1.webp')
    expect(giro.total).toBe(12)
  })
})

describe('Giro360: setas', () => {
  test('avancar() anda um quadro e, no último, volta ao primeiro', () => {
    expect(umGiro().avancar().atual).toBe(1)
    expect(umGiro().irPara(11).avancar().atual).toBe(0)
  })

  test('recuar() no primeiro vai ao último', () => {
    expect(umGiro().recuar().atual).toBe(11)
  })

  test('não muda o giro original (imutável)', () => {
    const giro = umGiro()
    giro.avancar()

    expect(giro.atual).toBe(0)
  })
})

describe('Giro360.quadroPorArraste', () => {
  test(`anda 1 quadro a cada ${PIXELS_POR_QUADRO} px: 28 px a partir do 0 dá o quadro 2`, () => {
    expect(PIXELS_POR_QUADRO).toBe(14)
    expect(umGiro().quadroPorArraste(0, 28)).toBe(2)
  })

  test('menos que um passo não anda; 20 px anda 1', () => {
    expect(umGiro().quadroPorArraste(0, 13)).toBe(0)
    expect(umGiro().quadroPorArraste(0, 20)).toBe(1)
  })

  test('arraste negativo dá a volta: -14 px a partir do 0, com 12 quadros, dá o quadro 11', () => {
    expect(umGiro().quadroPorArraste(0, -14)).toBe(11)
  })

  test('passa do fim e dá a volta: +28 px a partir do 11 dá o quadro 1', () => {
    expect(umGiro().quadroPorArraste(11, 28)).toBe(1)
  })
})
