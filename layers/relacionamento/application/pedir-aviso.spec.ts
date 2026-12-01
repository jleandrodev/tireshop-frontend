import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarLeadsGatewayFalso } from './__falsos__/leads-gateway-falso'
import { pedirAviso } from './pedir-aviso'

// T-0408 · REQ-04-21 (RNF-08): o Avise-me valida antes de chamar a porta.

describe('pedirAviso', () => {
  test('com o produto "4360" e "cliente@exemplo.com.br", chama a porta e devolve a confirmação', async () => {
    const gateway = criarLeadsGatewayFalso()

    const resultado = await pedirAviso(gateway, {
      produtoId: '4360',
      email: 'cliente@exemplo.com.br',
    })

    expect(resultado).toEqual({
      ok: true,
      valor: {
        mensagem: 'Pronto: avisamos cliente@exemplo.com.br assim que o pneu voltar ao estoque.',
      },
    })
    expect(gateway.chamadasDeAviso).toHaveLength(1)
    expect(gateway.chamadasDeAviso[0]?.produtoId).toBe('4360')
  })

  test('"Cliente@Exemplo.com.br" é enviado em minúsculas', async () => {
    const gateway = criarLeadsGatewayFalso()

    await pedirAviso(gateway, { produtoId: '4360', email: 'Cliente@Exemplo.com.br' })

    expect(gateway.chamadasDeAviso[0]?.email.valor).toBe('cliente@exemplo.com.br')
  })

  test.each([['cliente@'], ['']])('%p devolve EmailInvalido e não chama a porta', async (email) => {
    const gateway = criarLeadsGatewayFalso()

    const resultado = await pedirAviso(gateway, { produtoId: '4360', email })

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('EmailInvalido')
    expect(gateway.chamadasDeAviso).toHaveLength(0)
  })

  test('código de produto vazio é recusado, sem chamar a porta', async () => {
    const gateway = criarLeadsGatewayFalso()

    const resultado = await pedirAviso(gateway, {
      produtoId: '  ',
      email: 'cliente@exemplo.com.br',
    })

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeValidacao')
    expect(gateway.chamadasDeAviso).toHaveLength(0)
  })

  test('erro de rede sai como Result de falha, sem lançar', async () => {
    const gateway = criarLeadsGatewayFalso()
    gateway.programarFalhaDoAviso(erroDeRede('tempo esgotado'))

    const resultado = await pedirAviso(gateway, {
      produtoId: '4360',
      email: 'cliente@exemplo.com.br',
    })

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })
})
