import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { HubDeLojasSchema } from '../../../layers/lojas/adapters/http/hub-de-lojas.schema'
import { LojaSchema } from '../../../layers/lojas/adapters/http/loja.schema'
import { responderHubDeLojas } from './lojas.get'
import { responderLoja } from './lojas/[slug].get'

// T-1211 · REQ-12-23, REQ-12-25: o mock serve o hub, as 5 lojas e a loja de demonstração sem
// banners. A lógica é pura (sem Nitro); o `defineEventHandler` de cada rota só liga a requisição a
// ela e põe o `content-type: application/problem+json` nas falhas (como as outras rotas do mock).

const raiz = join(import.meta.dirname, '..', '..', '..')
const chaveApiBase = 'NUXT_PUBLIC_API_BASE'
const originalApiBase = process.env[chaveApiBase]

afterEach(() => {
  if (originalApiBase === undefined) delete process.env[chaveApiBase]
  else process.env[chaveApiBase] = originalApiBase
})

function ler(caminho: string): unknown {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', caminho), 'utf8'))
}

const SLUGS = ['novo-hamburgo', 'joinville', 'curitiba', 'sao-paulo', 'ribeirao-preto']

function hub(query: Record<string, unknown> = {}) {
  delete process.env[chaveApiBase]
  return responderHubDeLojas({ query, instancia: '/api/mock/lojas' })
}

function loja(slug: string, query: Record<string, unknown> = {}) {
  delete process.env[chaveApiBase]
  return responderLoja({
    query,
    instancia: `/api/mock/lojas/${slug}`,
    slug,
    lojas: ler('_base/lojas.json') as { slug: string }[],
    lojaSemBanners: async () => ler('loja-curitiba-sem-banners.json'),
  })
}

function corpo<T>(resultado: { tipo: string; corpo?: unknown }): T {
  if (resultado.tipo !== 'ok') throw new Error(`esperava sucesso: ${JSON.stringify(resultado)}`)
  return resultado.corpo as T
}

describe('GET /api/mock/lojas', () => {
  test('devolve 5 lojas, com novo-hamburgo primeiro, e valida no HubDeLojasSchema', async () => {
    const resposta = corpo<{ lojas: { slug: string }[] }>(await hub())

    expect(resposta.lojas.map((item) => item.slug)).toEqual(SLUGS)
    expect(HubDeLojasSchema.safeParse(resposta).success).toBe(true)
  })

  test('curitiba-sem-banners não aparece na lista do hub', async () => {
    const resposta = corpo<{ lojas: { slug: string }[] }>(await hub())

    expect(resposta.lojas.map((item) => item.slug)).not.toContain('curitiba-sem-banners')
  })

  test('?_falha=500 e ?_atraso=300 funcionam', async () => {
    expect(await hub({ _falha: '500' })).toMatchObject({ tipo: 'falha', status: 500 })

    const inicio = Date.now()
    expect((await hub({ _atraso: '300' })).tipo).toBe('ok')
    expect(Date.now() - inicio).toBeGreaterThanOrEqual(290)
  })
})

describe('GET /api/mock/lojas/{slug}', () => {
  test.each(SLUGS)('/lojas/%s responde 200 e valida no LojaSchema', async (slug) => {
    const resposta = corpo<{ slug: string }>(await loja(slug))

    expect(resposta.slug).toBe(slug)
    expect(LojaSchema.safeParse(resposta).success).toBe(true)
  })

  test('/lojas/curitiba tem 3 banners; /lojas/curitiba-sem-banners tem banners: [] e vitrine: []', async () => {
    const curitiba = corpo<{ banners: unknown[] }>(await loja('curitiba'))
    const semBanners = corpo<{ slug: string; banners: unknown[]; vitrine: unknown[] }>(
      await loja('curitiba-sem-banners'),
    )

    expect(curitiba.banners).toHaveLength(3)
    expect(semBanners.banners).toEqual([])
    expect(semBanners.vitrine).toEqual([])
    expect(LojaSchema.safeParse(semBanners).success).toBe(true)
  })

  test('/lojas/florianopolis responde 404 em problem+json', async () => {
    expect(await loja('florianopolis')).toMatchObject({
      tipo: 'falha',
      status: 404,
      corpo: {
        type: 'https://api.tireshop.com.br/erros/nao-encontrado',
        title: 'Loja não encontrada',
        status: 404,
        instance: '/lojas/florianopolis',
      },
    })
  })

  test('?_falha=500 e ?_atraso=300 funcionam', async () => {
    expect(await loja('curitiba', { _falha: '500' })).toMatchObject({ tipo: 'falha', status: 500 })

    const inicio = Date.now()
    expect((await loja('curitiba', { _atraso: '300' })).tipo).toBe('ok')
    expect(Date.now() - inicio).toBeGreaterThanOrEqual(290)
  })

  test('com a API de verdade configurada, o mock fica desligado', async () => {
    process.env[chaveApiBase] = 'https://api.tireshop.com.br'

    const resultado = await responderLoja({
      query: {},
      instancia: '/api/mock/lojas/curitiba',
      slug: 'curitiba',
      lojas: [],
      lojaSemBanners: async () => ({}),
    })

    expect(resultado).toEqual({ tipo: 'desligado' })
  })
})
