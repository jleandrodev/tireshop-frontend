import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarFreteGatewayFalso } from './__falsos__/frete-gateway-falso'
import { simularFrete } from './simular-frete'

// T-0407 · REQ-04-09 (RNF-08): o caso de uso valida antes de chamar a porta.

const ENTRADA = {
  cep: '80010000',
  itens: [{ produtoId: '3084', quantidade: 4 }],
  tipo: 'endereco' as const,
}

describe('simularFrete', () => {
  test('com "80010000", produto "3084", quantidade 4 e endereco, chama a porta e devolve a simulação', async () => {
    const gateway = criarFreteGatewayFalso()

    const resultado = await simularFrete(gateway, ENTRADA)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.resumo()).toBe('Chega em 2 a 4 dias úteis · Frete grátis')
    expect(gateway.chamadas).toHaveLength(1)
    expect(gateway.chamadas[0]?.cep.digitos).toBe('80010000')
    expect(gateway.chamadas[0]?.itens).toEqual([{ produtoId: '3084', quantidade: 4 }])
    expect(gateway.chamadas[0]?.tipo).toBe('endereco')
  })

  test('CEP incompleto devolve CepInvalido e não chama a porta', async () => {
    const gateway = criarFreteGatewayFalso()

    const resultado = await simularFrete(gateway, { ...ENTRADA, cep: '8001' })

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('CepInvalido')
    expect(gateway.chamadas).toHaveLength(0)
  })

  test.each([0, 9, 2.5])(
    'quantidade %p devolve ErroDeValidacao sem chamar a porta',
    async (quantidade) => {
      const gateway = criarFreteGatewayFalso()

      const resultado = await simularFrete(gateway, {
        ...ENTRADA,
        itens: [{ produtoId: '3084', quantidade }],
      })

      expect(resultado.ok).toBe(false)
      if (resultado.ok) throw new Error('esperava falha')
      expect(resultado.erro.tipo).toBe('ErroDeValidacao')
      expect(gateway.chamadas).toHaveLength(0)
    },
  )

  // T-1443: o carrinho inteiro vai numa simulação só.
  test('com vários itens, todos chegam à porta numa chamada', async () => {
    const gateway = criarFreteGatewayFalso()
    const itens = [
      { produtoId: '3084', quantidade: 4 },
      { produtoId: '2917', quantidade: 2 },
    ]

    await simularFrete(gateway, { ...ENTRADA, itens })

    expect(gateway.chamadas).toHaveLength(1)
    expect(gateway.chamadas[0]?.itens).toEqual(itens)
  })

  test('sem itens devolve ErroDeValidacao sem chamar a porta', async () => {
    const gateway = criarFreteGatewayFalso()

    const resultado = await simularFrete(gateway, { ...ENTRADA, itens: [] })

    expect(!resultado.ok && resultado.erro.tipo).toBe('ErroDeValidacao')
    expect(gateway.chamadas).toHaveLength(0)
  })

  test('repassa "oficina" quando o cliente escolhe a oficina conveniada', async () => {
    const gateway = criarFreteGatewayFalso()

    await simularFrete(gateway, { ...ENTRADA, tipo: 'oficina' })

    expect(gateway.chamadas[0]?.tipo).toBe('oficina')
  })

  test('CepNaoAtendido da porta sai como falha, com a mensagem do servidor', async () => {
    const gateway = criarFreteGatewayFalso()
    gateway.programarFalha({ tipo: 'CepNaoAtendido', mensagem: 'Ainda não entregamos neste CEP.' })

    const resultado = await simularFrete(gateway, ENTRADA)

    expect(resultado).toEqual({
      ok: false,
      erro: { tipo: 'CepNaoAtendido', mensagem: 'Ainda não entregamos neste CEP.' },
    })
  })

  test('erro de rede sai como Result de falha, sem lançar', async () => {
    const gateway = criarFreteGatewayFalso()
    gateway.programarFalha(erroDeRede('tempo esgotado'))

    const resultado = await simularFrete(gateway, ENTRADA)

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })
})
