import { afterEach, describe, expect, test } from 'vitest'
import { InstitucionalSchema } from '../../../layers/conteudo/adapters/http/institucional.schema'
import { responderInstitucional } from './institucional.get'

// T-1105 · REQ-11-13: o mock serve `GET /institucional`. A lógica é pura (sem Nitro); a rota é
// conferida contra `pnpm dev` pelo e2e do Sobre nós (T-1108).

const chaveApiBase = 'NUXT_PUBLIC_API_BASE'
const originalApiBase = process.env[chaveApiBase]

afterEach(() => {
  if (originalApiBase === undefined) delete process.env[chaveApiBase]
  else process.env[chaveApiBase] = originalApiBase
})

async function institucional(query: Record<string, unknown> = {}) {
  delete process.env[chaveApiBase]
  return responderInstitucional({ query, instancia: '/api/mock/institucional' })
}

describe('GET /api/mock/institucional', () => {
  test('devolve o título "Olá, somos a TireShop!" e valida no InstitucionalSchema', async () => {
    const resultado = await institucional()

    if (resultado.tipo !== 'ok') throw new Error('esperava sucesso')
    expect((resultado.corpo as { titulo: string }).titulo).toBe('Olá, somos a TireShop!')
    expect(InstitucionalSchema.safeParse(resultado.corpo).success).toBe(true)
  })

  test('?_falha=500 devolve problem+json com status 500', async () => {
    expect(await institucional({ _falha: '500' })).toMatchObject({
      tipo: 'falha',
      status: 500,
      corpo: { status: 500, type: expect.any(String), title: expect.any(String) },
    })
  })
})
