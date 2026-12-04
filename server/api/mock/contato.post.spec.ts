import { describe, expect, test } from 'vitest'
import exemplo from '../../../docs/api/examples/contato.requisicao.json'
import { responderContato } from './contato.post'

// T-1447 · REQ-14-16: o mock de `POST /contato`.
const base = { query: {}, instancia: '/api/mock/contato' }

describe('POST /contato (mock)', () => {
  test('o exemplo do contrato é aceito', async () => {
    const resultado = await responderContato({ ...base, corpo: exemplo })

    expect(resultado.tipo).toBe('ok')
  })

  test('corpo errado dá 422 apontando o campo', async () => {
    const resultado = await responderContato({ ...base, corpo: { ...exemplo, telefone: '1' } })

    if (resultado.tipo !== 'invalido') throw new Error('esperava 422')
    expect(resultado.corpo.erros.map((e) => e.campo)).toEqual(['telefone'])
  })
})
