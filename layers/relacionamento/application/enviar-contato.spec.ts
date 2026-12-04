import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarLeadsGatewayFalso } from './__falsos__/leads-gateway-falso'
import { enviarContato } from './enviar-contato'

// T-1446 · REQ-14-16: o caso de uso valida antes de chamar a porta.
const DADOS = {
  nome: '  Marina Exemplo ',
  email: 'Cliente@Exemplo.com.br',
  telefone: '(41) 99999-0000',
  assunto: 'pedido',
  numeroPedido: ' ',
  mensagem: 'Quando chega o meu pedido?',
}

describe('enviarContato', () => {
  test('normaliza os campos e manda uma vez; pedido em branco vira null', async () => {
    const gateway = criarLeadsGatewayFalso()

    const resultado = await enviarContato(gateway, DADOS)

    expect(resultado.ok).toBe(true)
    expect(gateway.contatos).toEqual([
      {
        nome: 'Marina Exemplo',
        email: 'cliente@exemplo.com.br',
        telefone: '41999990000',
        assunto: 'pedido',
        numeroPedido: null,
        mensagem: 'Quando chega o meu pedido?',
      },
    ])
  })

  test('campos errados voltam todos de uma vez, sem chamar a porta', async () => {
    const gateway = criarLeadsGatewayFalso()

    const resultado = await enviarContato(gateway, {
      nome: '',
      email: 'x',
      telefone: '123',
      assunto: '',
      numeroPedido: '',
      mensagem: 'oi',
    })

    if (resultado.ok || resultado.erro.tipo !== 'ErroDeValidacao') {
      throw new Error('esperava ErroDeValidacao')
    }
    expect(resultado.erro.campos.map((c) => c.campo)).toEqual([
      'nome',
      'email',
      'telefone',
      'assunto',
      'mensagem',
    ])
    expect(gateway.contatos).toHaveLength(0)
  })

  test('mensagem acima de 2000 letras é recusada', async () => {
    const resultado = await enviarContato(criarLeadsGatewayFalso(), {
      ...DADOS,
      mensagem: 'a'.repeat(2001),
    })

    expect(!resultado.ok && resultado.erro.tipo).toBe('ErroDeValidacao')
  })

  test('falha da porta sai como Result', async () => {
    const gateway = criarLeadsGatewayFalso()
    gateway.programarFalha(erroDeRede('tempo esgotado'))

    const resultado = await enviarContato(gateway, DADOS)

    expect(!resultado.ok && resultado.erro.tipo).toBe('ErroDeRede')
  })
})
