import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createApp, createRouter, defineEventHandler, toWebHandler } from 'h3'
import { afterEach, describe, expect, test } from 'vitest'
import { ProdutosParaCompararSchema } from '../../../../layers/catalogo/adapters/http/produtos-para-comparar.schema'
import { responderComparar } from './comparar.get'

// T-0809 · REQ-08-17: o mock de `GET /produtos/comparar`, a partir de `_base/produtos.json`. A
// lógica é pura (sem Nitro); a rota é conferida contra `pnpm dev` pelo e2e do Comparar (T-0814).

const raiz = join(import.meta.dirname, '..', '..', '..', '..')
const chaveApiBase = 'NUXT_PUBLIC_API_BASE'
const originalApiBase = process.env[chaveApiBase]

afterEach(() => {
  if (originalApiBase === undefined) delete process.env[chaveApiBase]
  else process.env[chaveApiBase] = originalApiBase
})

function ler(caminho: string): unknown {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', caminho), 'utf8'))
}

function comparar(query: Record<string, unknown>) {
  delete process.env[chaveApiBase]
  return responderComparar({
    query,
    instancia: '/api/mock/produtos/comparar',
    produtos: ler('_base/produtos.json') as { id: string }[],
  })
}

function idsDe(resultado: Awaited<ReturnType<typeof comparar>>): string[] {
  if (resultado.tipo !== 'ok') throw new Error(`esperava sucesso: ${JSON.stringify(resultado)}`)
  return resultado.corpo.itens.map((item) => (item as { id: string }).id)
}

describe('GET /api/mock/produtos/comparar', () => {
  test('?ids=3084,3026,4223 devolve os 3 produtos completos, nessa ordem (igual a produtos-comparar.json)', async () => {
    const resultado = await comparar({ ids: '3084,3026,4223' })

    expect(idsDe(resultado)).toEqual(['3084', '3026', '4223'])
    expect(resultado).toEqual({ tipo: 'ok', corpo: ler('produtos-comparar.json') })
  })

  test('?ids=4223,3084 devolve na ordem 4223, 3084', async () => {
    expect(idsDe(await comparar({ ids: '4223,3084' }))).toEqual(['4223', '3084'])
  })

  test('?ids=3084,9999,4223 omite o 9999 e devolve 2', async () => {
    expect(idsDe(await comparar({ ids: '3084,9999,4223' }))).toEqual(['3084', '4223'])
  })

  test('o 4360 vem como na página de produto: sem estoque', async () => {
    const resultado = await comparar({ ids: '3084,4360' })

    if (resultado.tipo !== 'ok') throw new Error('esperava sucesso')
    expect(resultado.corpo.itens[1]).toMatchObject({ id: '4360', disponibilidade: 'sem_estoque' })
  })

  test.each([
    ['1 código', '3084'],
    ['5 códigos', '3084,3026,4223,3343,2216'],
    ['nenhum código', undefined],
    ['o mesmo código duas vezes', '3084,3084'],
  ])('%s devolve 422 em problem+json', async (_caso, ids) => {
    const resultado = await comparar(ids === undefined ? {} : { ids })

    if (resultado.tipo !== 'falha') throw new Error('esperava 422')
    expect(resultado.status).toBe(422)
    expect(resultado.corpo).toMatchObject({
      type: 'https://api.tireshop.com.br/erros/validacao',
      status: 422,
      erros: [{ campo: 'ids' }],
    })
  })

  test('?_falha=500 e mock desligado seguem a convenção do mock', async () => {
    const falha = await comparar({ ids: '3084,3026', _falha: '500' })
    process.env[chaveApiBase] = 'https://api.tireshop.com.br'
    const desligado = await responderComparar({
      query: { ids: '3084,3026' },
      instancia: '/api/mock/produtos/comparar',
      produtos: [],
    })

    expect(falha).toMatchObject({ tipo: 'falha', status: 500 })
    expect(desligado).toEqual({ tipo: 'desligado' })
  })

  test('?_atraso atrasa a resposta', async () => {
    const inicio = Date.now()
    await comparar({ ids: '3084,3026', _atraso: '60' })
    expect(Date.now() - inicio).toBeGreaterThanOrEqual(50)
  })

  test('a resposta valida no ProdutosParaCompararSchema', async () => {
    const resultado = await comparar({ ids: '3084,3026,4223,4360' })

    if (resultado.tipo !== 'ok') throw new Error('esperava sucesso')
    expect(ProdutosParaCompararSchema.safeParse(resultado.corpo).success).toBe(true)
  })

  test('/produtos/comparar não é confundido com /produtos/{id}: rota fixa ao lado de [id], e o roteador prefere o segmento fixo', async () => {
    const pasta = join(raiz, 'server', 'api', 'mock', 'produtos')
    expect(existsSync(join(pasta, 'comparar.get.ts'))).toBe(true)
    expect(existsSync(join(pasta, '[id].get.ts'))).toBe(true)

    const roteador = createRouter()
      .get(
        '/produtos/:id',
        defineEventHandler(() => 'produto'),
      )
      .get(
        '/produtos/comparar',
        defineEventHandler(() => 'comparar'),
      )
    const app = createApp().use(roteador)
    const resposta = await toWebHandler(app)(new Request('http://x/produtos/comparar?ids=1,2'))

    expect(await resposta.text()).toBe('comparar')
  })
})
