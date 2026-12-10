import { afterEach, describe, expect, test } from 'vitest'
import { PaginaEmBlocosSchema } from '../../../../layers/conteudo/adapters/http/pagina-em-blocos.schema'
import { responderPagina } from './[slug].get'

// T-2106 · REQ-21-04: o mock serve a LP modelo e responde 404 para o resto.

const chaveApiBase = 'NUXT_PUBLIC_API_BASE'
const originalApiBase = process.env[chaveApiBase]

afterEach(() => {
  if (originalApiBase === undefined) delete process.env[chaveApiBase]
  else process.env[chaveApiBase] = originalApiBase
})

function pagina(slug: string, query: Record<string, unknown> = {}) {
  delete process.env[chaveApiBase]
  return responderPagina({ query, instancia: `/api/mock/paginas/${slug}`, slug })
}

describe('GET /api/mock/paginas/{slug}', () => {
  test('modelo responde a fixture, que valida no PaginaEmBlocosSchema', async () => {
    const resultado = await pagina('modelo')

    expect(resultado.tipo).toBe('ok')
    if (resultado.tipo !== 'ok') return
    expect(PaginaEmBlocosSchema.safeParse(resultado.corpo).success).toBe(true)
  })

  test('slug desconhecido (inclusive nome de propriedade do objeto) responde 404 em problem+json', async () => {
    for (const slug of ['nao-existe', 'constructor', '..']) {
      expect(await pagina(slug), slug).toMatchObject({
        tipo: 'falha',
        status: 404,
        corpo: { status: 404, title: 'Página não encontrada' },
      })
    }
  })

  test('?_falha=500 devolve problem+json', async () => {
    expect(await pagina('modelo', { _falha: '500' })).toMatchObject({ tipo: 'falha', status: 500 })
  })
})
