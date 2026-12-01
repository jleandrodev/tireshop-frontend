import { describe, expect, test } from 'vitest'
import { Dinheiro } from '#layers/shared'
import { PrazoEntrega } from './prazo-entrega'
import { SimulacaoDeFrete, type Frete, type TipoDeEntrega } from './simulacao-de-frete'

// T-0406 · REQ-04-09 (docs/domain/entrega.md): prazo e frete em texto, sem calcular nada.

function umPrazo(minimo = 2, maximo = 4): PrazoEntrega {
  const resultado = PrazoEntrega.de(minimo, maximo)
  if (!resultado.ok) throw new Error(resultado.erro.motivo)
  return resultado.valor
}

function umaSimulacao(frete: Frete = 'gratis', tipo: TipoDeEntrega = 'endereco') {
  return SimulacaoDeFrete.de({ prazo: umPrazo(), frete, tipo })
}

describe('PrazoEntrega', () => {
  test('de 2 a 4 dá "Chega em 2 a 4 dias úteis"', () => {
    expect(umPrazo(2, 4).texto()).toBe('Chega em 2 a 4 dias úteis')
  })

  test('mínimo igual ao máximo dá "Chega em 3 dias úteis"', () => {
    expect(umPrazo(3, 3).texto()).toBe('Chega em 3 dias úteis')
  })

  test('um dia só fica no singular', () => {
    expect(umPrazo(1, 1).texto()).toBe('Chega em 1 dia útil')
  })

  test('recusa mínimo maior que o máximo', () => {
    const resultado = PrazoEntrega.de(5, 2)

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('PrazoInvalido')
  })

  test.each([
    [-1, 2],
    [0, -3],
    [1.5, 3],
  ])('recusa %p a %p', (minimo, maximo) => {
    expect(PrazoEntrega.de(minimo, maximo).ok).toBe(false)
  })

  test('aceita zero (mesmo dia)', () => {
    expect(PrazoEntrega.de(0, 1).ok).toBe(true)
  })
})

describe('SimulacaoDeFrete', () => {
  test('frete "gratis" dá "Frete grátis"', () => {
    expect(umaSimulacao('gratis').textoDoFrete()).toBe('Frete grátis')
  })

  test('"a_calcular" dá "Frete calculado no carrinho"', () => {
    expect(umaSimulacao('a_calcular').textoDoFrete()).toBe('Frete calculado no carrinho')
  })

  test('valor de 3990 centavos dá "R$ 39,90"', () => {
    const valor = Dinheiro.deCentavos(3990)
    if (!valor.ok) throw new Error('dinheiro de prova inválido')

    expect(umaSimulacao(valor.valor).textoDoFrete().replace(/\s/g, ' ')).toBe('R$ 39,90')
  })

  test('resumo() junta "Chega em 2 a 4 dias úteis · Frete grátis"', () => {
    expect(umaSimulacao().resumo()).toBe('Chega em 2 a 4 dias úteis · Frete grátis')
  })

  test('com tipo "oficina", o resumo diz "na oficina conveniada"', () => {
    expect(umaSimulacao('gratis', 'oficina').resumo()).toBe(
      'Chega em 2 a 4 dias úteis na oficina conveniada · Frete grátis',
    )
  })

  test('guarda a mensagem do servidor, quando vem', () => {
    const simulacao = SimulacaoDeFrete.de({
      prazo: umPrazo(),
      frete: 'gratis',
      tipo: 'endereco',
      mensagem: 'Chega em 2 a 4 dias úteis · Frete grátis',
    })

    expect(simulacao.mensagem).toBe('Chega em 2 a 4 dias úteis · Frete grátis')
  })
})
