import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import {
  FatiaDeAvaliacoesSchema,
  ResumoDeAvaliacoesSchema,
} from '../../../../../layers/avaliacoes/adapters/http/avaliacoes.schema'
import type {
  FatiaDoMock,
  ProdutoComAvaliacao,
  ResumoDoMock,
} from '../../../../utils/mock-avaliacoes'
import { responderAvaliacoesDoProduto } from './avaliacoes/index.get'
import { responderResumoDoProduto } from './avaliacoes/resumo.get'

// T-0707 · REQ-07-04, REQ-07-05, REQ-07-06: o resumo do produto e a lista em fatias. A lógica é
// pura (sem Nitro); as rotas foram conferidas contra `pnpm dev` pelos e2e do módulo 07.

const raiz = join(import.meta.dirname, '..', '..', '..', '..', '..')
const chaveApiBase = 'NUXT_PUBLIC_API_BASE'
const originalApiBase = process.env[chaveApiBase]

afterEach(() => {
  if (originalApiBase === undefined) delete process.env[chaveApiBase]
  else process.env[chaveApiBase] = originalApiBase
})

function ler<T>(nome: string): T {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', `${nome}.json`), 'utf8')) as T
}

function base() {
  return {
    produtos: ler<ProdutoComAvaliacao[]>('_base/produtos'),
    resumoDo3084: ler<ResumoDoMock>('produto-3084-avaliacoes-resumo'),
    listaDo3084: ler<FatiaDoMock>('produto-3084-avaliacoes'),
  }
}

function resumo(id: string, query: Record<string, unknown> = {}) {
  return responderResumoDoProduto({
    query,
    instancia: `/api/mock/produtos/${id}/avaliacoes/resumo`,
    id,
    ...base(),
  })
}

function lista(id: string, query: Record<string, unknown> = {}) {
  return responderAvaliacoesDoProduto({
    query,
    instancia: `/api/mock/produtos/${id}/avaliacoes`,
    id,
    ...base(),
  })
}

function corpo<T>(resultado: Awaited<ReturnType<typeof lista>>): T {
  if (resultado.tipo !== 'ok') throw new Error('esperava sucesso: ' + JSON.stringify(resultado))
  return resultado.corpo as T
}

describe('GET /api/mock/produtos/{id}/avaliacoes/resumo', () => {
  test('/produtos/3084/avaliacoes/resumo devolve a fixture: nota 4,9, total 31 e 6 destaques', async () => {
    delete process.env[chaveApiBase]

    const resultado = corpo<ResumoDoMock>(await resumo('3084'))

    expect(resultado).toEqual(ler('produto-3084-avaliacoes-resumo'))
    expect(resultado.nota).toBe(4.9)
    expect(resultado.total).toBe(31)
    expect(resultado.destaques).toHaveLength(6)
  })

  test('outro produto (3016) usa o total e a nota do produto, e repete o banco em ordem fixa', async () => {
    delete process.env[chaveApiBase]

    const primeira = corpo<ResumoDoMock>(await resumo('3016'))
    const segunda = corpo<ResumoDoMock>(await resumo('3016'))

    expect(primeira).toMatchObject({ nota: 4.7, total: 12, ilustrativo: true })
    expect(primeira.destaques.map((a) => a.id)).toEqual([
      '3016-1',
      '3016-2',
      '3016-3',
      '3016-4',
      '3016-5',
      '3016-6',
    ])
    expect(primeira.destaques[0]?.autor).toBe('Fernanda S.')
    expect(segunda).toEqual(primeira)
  })

  test('produto sem avaliação: total 0 e nenhum destaque, e ainda valida no schema', async () => {
    delete process.env[chaveApiBase]
    const dados = base()

    const resultado = await responderResumoDoProduto({
      query: {},
      instancia: '/api/mock/produtos/1/avaliacoes/resumo',
      id: '1',
      ...dados,
      produtos: [{ id: '1', avaliacao: null }],
    })

    const corpoDoResumo = corpo<ResumoDoMock>(resultado)
    expect(corpoDoResumo).toMatchObject({ total: 0, destaques: [] })
    expect(ResumoDeAvaliacoesSchema.safeParse(corpoDoResumo).success).toBe(true)
  })

  test('produto inexistente (9999) devolve 404', async () => {
    delete process.env[chaveApiBase]

    expect(await resumo('9999')).toMatchObject({
      tipo: 'falha',
      status: 404,
      corpo: { status: 404, title: 'Produto não encontrado' },
    })
  })

  test.each(['3084', '3016', '4360'])(
    'a resposta de %s valida no schema e traz ilustrativo: true',
    async (id) => {
      delete process.env[chaveApiBase]

      const resultado = corpo<ResumoDoMock>(await resumo(id))

      expect(ResumoDeAvaliacoesSchema.safeParse(resultado).success).toBe(true)
      expect(resultado.ilustrativo).toBe(true)
    },
  )

  test('?_falha=500 e ?_atraso funcionam', async () => {
    delete process.env[chaveApiBase]

    expect(await resumo('3084', { _falha: '500' })).toMatchObject({ tipo: 'falha', status: 500 })
    const inicio = Date.now()
    await resumo('3084', { _atraso: '50' })
    expect(Date.now() - inicio).toBeGreaterThanOrEqual(45)
  })
})

describe('GET /api/mock/produtos/{id}/avaliacoes', () => {
  test('/produtos/3084/avaliacoes?deslocamento=6&limite=5 devolve os 5 itens da fixture, o primeiro com id 3084-7', async () => {
    delete process.env[chaveApiBase]

    const resultado = corpo<FatiaDoMock>(await lista('3084', { deslocamento: '6', limite: '5' }))

    expect(resultado).toEqual(ler('produto-3084-avaliacoes'))
    expect(resultado.itens[0]?.id).toBe('3084-7')
  })

  test('deslocamento=26&limite=5 devolve os 5 últimos; deslocamento=31 devolve itens: [] com total 31', async () => {
    delete process.env[chaveApiBase]

    const ultimos = corpo<FatiaDoMock>(await lista('3084', { deslocamento: '26', limite: '5' }))
    const alem = corpo<FatiaDoMock>(await lista('3084', { deslocamento: '31', limite: '5' }))

    expect(ultimos.itens.map((a) => a.id)).toEqual([
      '3084-27',
      '3084-28',
      '3084-29',
      '3084-30',
      '3084-31',
    ])
    expect(alem).toMatchObject({ itens: [], total: 31, deslocamento: 31 })
  })

  test('sem consulta, deslocamento 0 e limite 5', async () => {
    delete process.env[chaveApiBase]

    const resultado = corpo<FatiaDoMock>(await lista('3084'))

    expect(resultado).toMatchObject({ deslocamento: 0, limite: 5 })
    expect(resultado.itens[0]?.id).toBe('3084-1')
  })

  test.each([
    [{ limite: '60' }, 'limite'],
    [{ limite: '0' }, 'limite'],
    [{ deslocamento: '-1' }, 'deslocamento'],
    [{ deslocamento: '2.5' }, 'deslocamento'],
  ])('%o devolve 422 com o campo %s', async (query, campo) => {
    delete process.env[chaveApiBase]

    expect(await lista('3084', query)).toMatchObject({
      tipo: 'falha',
      status: 422,
      corpo: { status: 422, erros: [{ campo }] },
    })
  })

  test('produto inexistente (9999) devolve 404', async () => {
    delete process.env[chaveApiBase]

    expect(await lista('9999', { deslocamento: '6', limite: '5' })).toMatchObject({
      tipo: 'falha',
      status: 404,
    })
  })

  test('outro produto (3016, 12 avaliações): deslocamento=6 traz 5; deslocamento=11 traz a última', async () => {
    delete process.env[chaveApiBase]

    const primeira = corpo<FatiaDoMock>(await lista('3016', { deslocamento: '6', limite: '5' }))
    const ultima = corpo<FatiaDoMock>(await lista('3016', { deslocamento: '11', limite: '5' }))

    expect(primeira.total).toBe(12)
    expect(primeira.itens.map((a) => a.id)).toEqual([
      '3016-7',
      '3016-8',
      '3016-9',
      '3016-10',
      '3016-11',
    ])
    expect(ultima.itens.map((a) => a.id)).toEqual(['3016-12'])
  })

  test.each([
    ['3084', '6'],
    ['3084', '26'],
    ['4360', '6'],
  ])(
    'a resposta de %s com deslocamento=%s valida no schema e traz ilustrativo: true',
    async (id, deslocamento) => {
      delete process.env[chaveApiBase]

      const resultado = corpo<FatiaDoMock>(await lista(id, { deslocamento, limite: '5' }))

      expect(FatiaDeAvaliacoesSchema.safeParse(resultado).success).toBe(true)
      expect(resultado.ilustrativo).toBe(true)
    },
  )

  test('?_falha=500 e ?_atraso funcionam', async () => {
    delete process.env[chaveApiBase]

    expect(await lista('3084', { _falha: '500' })).toMatchObject({ tipo: 'falha', status: 500 })
    const inicio = Date.now()
    await lista('3084', { _atraso: '50' })
    expect(Date.now() - inicio).toBeGreaterThanOrEqual(45)
  })
})
