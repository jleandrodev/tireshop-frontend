import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { ResumoDeAvaliacoesSchema } from '../../../../layers/avaliacoes/adapters/http/avaliacoes.schema'
import { responderResumoDaLoja } from './resumo.get'

// T-0707 · REQ-07-02: `GET /api/mock/avaliacoes/resumo` serve `avaliacoes-resumo.json`.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')
const chaveApiBase = 'NUXT_PUBLIC_API_BASE'
const originalApiBase = process.env[chaveApiBase]

afterEach(() => {
  if (originalApiBase === undefined) delete process.env[chaveApiBase]
  else process.env[chaveApiBase] = originalApiBase
})

function fixture(): unknown {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', 'avaliacoes-resumo.json'), 'utf8'))
}

function responder(query: Record<string, unknown> = {}) {
  return responderResumoDaLoja({
    query,
    instancia: '/api/mock/avaliacoes/resumo',
    lerFixture: async () => fixture(),
  })
}

describe('GET /api/mock/avaliacoes/resumo', () => {
  test('devolve avaliacoes-resumo.json, que valida no schema e traz ilustrativo: true', async () => {
    delete process.env[chaveApiBase]

    const resultado = await responder()

    expect(resultado).toEqual({ tipo: 'ok', corpo: fixture() })
    if (resultado.tipo !== 'ok') throw new Error('esperava sucesso')
    expect(ResumoDeAvaliacoesSchema.safeParse(resultado.corpo).success).toBe(true)
    expect(resultado.corpo).toMatchObject({ ilustrativo: true })
  })

  test('?_falha=500 e ?_atraso funcionam', async () => {
    delete process.env[chaveApiBase]

    expect(await responder({ _falha: '500' })).toMatchObject({ tipo: 'falha', status: 500 })
    const inicio = Date.now()
    await responder({ _atraso: '50' })
    expect(Date.now() - inicio).toBeGreaterThanOrEqual(45)
  })
})
