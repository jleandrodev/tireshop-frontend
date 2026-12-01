import { afterEach, describe, expect, test } from 'vitest'
import { PoliticaSchema } from '../../../layers/conteudo/adapters/http/politica.schema'
import { lerPoliticasBase, responderPolitica, responderPoliticas } from './politicas.get'

// T-1007 · REQ-10-10, REQ-10-13: o mock serve as 8 políticas e responde 404 para o resto. A lógica
// é pura (sem Nitro); as rotas são conferidas contra `pnpm dev` pelo e2e (T-1012, T-1013).

const chaveApiBase = 'NUXT_PUBLIC_API_BASE'
const originalApiBase = process.env[chaveApiBase]

afterEach(() => {
  if (originalApiBase === undefined) delete process.env[chaveApiBase]
  else process.env[chaveApiBase] = originalApiBase
})

async function lista(query: Record<string, unknown> = {}) {
  delete process.env[chaveApiBase]
  return responderPoliticas({
    query,
    instancia: '/api/mock/politicas',
    politicas: await lerPoliticasBase(),
  })
}

async function politica(slug: string, query: Record<string, unknown> = {}) {
  delete process.env[chaveApiBase]
  return responderPolitica({
    query,
    instancia: `/api/mock/politicas/${slug}`,
    slug,
    politicas: await lerPoliticasBase(),
  })
}

function corpo(resultado: Awaited<ReturnType<typeof lista>>): unknown {
  if (resultado.tipo !== 'ok') throw new Error('esperava sucesso: ' + JSON.stringify(resultado))
  return resultado.corpo
}

describe('GET /api/mock/politicas', () => {
  test('devolve 8 itens, prazo-de-entrega primeiro e perguntas-frequentes por último', async () => {
    const { itens } = corpo(await lista()) as { itens: { slug: string }[] }

    expect(itens).toHaveLength(8)
    expect(itens[0]?.slug).toBe('prazo-de-entrega')
    expect(itens.at(-1)?.slug).toBe('perguntas-frequentes')
  })

  test('cada item tem só slug, rotuloMenu e icone', async () => {
    const { itens } = corpo(await lista()) as { itens: Record<string, unknown>[] }

    for (const item of itens)
      expect(Object.keys(item).sort()).toEqual(['icone', 'rotuloMenu', 'slug'])
  })

  test('?_falha=500 devolve problem+json; ?_atraso=300 demora pelo menos 300 ms', async () => {
    expect(await lista({ _falha: '500' })).toMatchObject({ tipo: 'falha', status: 500 })

    const antes = Date.now()
    await lista({ _atraso: '300' })
    expect(Date.now() - antes).toBeGreaterThanOrEqual(295)
  }, 10_000)
})

describe('GET /api/mock/politicas/{slug}', () => {
  test('trocas-e-devolucoes devolve o título literal do site', async () => {
    const pagina = corpo(await politica('trocas-e-devolucoes')) as { titulo: string }

    expect(pagina.titulo).toBe('Política de trocas e devoluções TireShop: Saiba como funciona')
  })

  test('cada um dos 8 slugs responde e valida no PoliticaSchema', async () => {
    const { itens } = corpo(await lista()) as { itens: { slug: string }[] }

    for (const { slug } of itens) {
      const resultado = await politica(slug)
      expect(resultado.tipo, slug).toBe('ok')
      expect(PoliticaSchema.safeParse(corpo(resultado)).success, slug).toBe(true)
    }
  })

  test('nao-existe responde 404 em problem+json', async () => {
    expect(await politica('nao-existe')).toMatchObject({
      tipo: 'falha',
      status: 404,
      corpo: { status: 404, title: 'Página não encontrada', type: expect.any(String) },
    })
  })

  test('?_falha=500 e ?_atraso=300 funcionam', async () => {
    expect(await politica('garantia', { _falha: '500' })).toMatchObject({
      tipo: 'falha',
      status: 500,
    })

    const antes = Date.now()
    expect((await politica('garantia', { _atraso: '300' })).tipo).toBe('ok')
    expect(Date.now() - antes).toBeGreaterThanOrEqual(295)
  }, 10_000)
})
