import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { ConfirmacaoSchema } from '../../../../../layers/relacionamento/adapters/http/newsletter.schema'
import { responderAviso } from './avise-me.post'

// T-0415 · REQ-04-21 (RNF-08): o mock aceita o Avise-me sem guardar o e-mail.

const raiz = join(import.meta.dirname, '..', '..', '..', '..', '..')
const chaveApiBase = 'NUXT_PUBLIC_API_BASE'
const originalApiBase = process.env[chaveApiBase]

afterEach(() => {
  if (originalApiBase === undefined) delete process.env[chaveApiBase]
  else process.env[chaveApiBase] = originalApiBase
})

function produtos(): { id: string }[] {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', '_base', 'produtos.json'), 'utf8'))
}

async function avisar(id: string, email: unknown) {
  delete process.env[chaveApiBase]
  return responderAviso({
    query: {},
    instancia: `/api/mock/produtos/${id}/avise-me`,
    id,
    corpo: { email },
    produtos: produtos(),
  })
}

describe('POST /api/mock/produtos/{id}/avise-me', () => {
  test('com e-mail válido devolve 201 e a mensagem com o e-mail enviado', async () => {
    expect(await avisar('4360', 'cliente@exemplo.com.br')).toEqual({
      tipo: 'ok',
      corpo: {
        mensagem: 'Pronto: avisamos cliente@exemplo.com.br assim que o pneu voltar ao estoque.',
      },
    })
  })

  test('e-mail inválido devolve 422 com erros[0].campo = "email"', async () => {
    expect(await avisar('4360', 'cliente@')).toMatchObject({
      tipo: 'invalido',
      corpo: { status: 422, erros: [{ campo: 'email' }] },
    })
  })

  test('produto inexistente devolve 404', async () => {
    expect(await avisar('9999', 'cliente@exemplo.com.br')).toMatchObject({
      tipo: 'falha',
      status: 404,
    })
  })

  test('o mesmo e-mail duas vezes devolve 201 nas duas (não revela se já existe)', async () => {
    const primeira = await avisar('4360', 'cliente@exemplo.com.br')
    const segunda = await avisar('4360', 'cliente@exemplo.com.br')

    expect(primeira.tipo).toBe('ok')
    expect(segunda).toEqual(primeira)
  })

  test('a resposta valida no ConfirmacaoSchema', async () => {
    const resultado = await avisar('4360', 'cliente@exemplo.com.br')

    if (resultado.tipo !== 'ok') throw new Error('esperava sucesso')
    expect(ConfirmacaoSchema.safeParse(resultado.corpo).success).toBe(true)
  })
})
