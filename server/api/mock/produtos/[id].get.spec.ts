import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { ProdutoSchema } from '../../../../layers/catalogo/adapters/http/produto.schema'
import { RelacionadosSchema } from '../../../../layers/catalogo/adapters/http/relacionados.schema'
import type { ProdutoBase } from '../../../utils/mock-catalogo'
import { responderProduto } from './[id].get'
import { responderRelacionados } from './[id]/relacionados.get'

// T-0413 · REQ-04-17, REQ-04-24: o mock serve o produto e os relacionados a partir de
// `_base/produtos.json`. A lógica é pura (sem Nitro); a rota foi conferida contra `pnpm dev`
// pelos e2e da página de produto.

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

function produtos(): ProdutoBase[] {
  return ler('_base/produtos.json') as ProdutoBase[]
}

async function produto(id: string, query: Record<string, unknown> = {}) {
  return responderProduto({
    query,
    instancia: `/api/mock/produtos/${id}`,
    id,
    produtos: produtos(),
  })
}

async function relacionados(id: string, query: Record<string, unknown> = {}) {
  return responderRelacionados({
    query,
    instancia: `/api/mock/produtos/${id}/relacionados`,
    id,
    produtos: produtos(),
  })
}

function itensDe(resultado: Awaited<ReturnType<typeof relacionados>>) {
  if (resultado.tipo !== 'ok') throw new Error('esperava sucesso')
  return (resultado.corpo as { itens: ProdutoBase[] }).itens
}

describe('GET /api/mock/produtos/{id}', () => {
  test('/produtos/3084 devolve o produto, igual a produto-3084.json', async () => {
    delete process.env[chaveApiBase]

    const resultado = await produto('3084')

    expect(resultado).toEqual({ tipo: 'ok', corpo: ler('produto-3084.json') })
  })

  test('/produtos/3016 vem com giro360 de 12 quadros', async () => {
    delete process.env[chaveApiBase]

    const resultado = await produto('3016')

    if (resultado.tipo !== 'ok') throw new Error('esperava sucesso')
    const corpo = resultado.corpo as { giro360: { quadros: string[] } }
    expect(corpo.giro360.quadros).toHaveLength(12)
  })

  test('/produtos/4360 vem sem_estoque, com preco: null, e com o id 4360', async () => {
    delete process.env[chaveApiBase]

    const resultado = await produto('4360')

    if (resultado.tipo !== 'ok') throw new Error('esperava sucesso')
    expect(resultado.corpo).toMatchObject({
      id: '4360',
      disponibilidade: 'sem_estoque',
      preco: null,
      previsaoChegada: '2026-12-12',
    })
  })

  test('/produtos/9999 devolve 404 em problem+json', async () => {
    delete process.env[chaveApiBase]

    const resultado = await produto('9999')

    expect(resultado).toMatchObject({
      tipo: 'falha',
      status: 404,
      corpo: { status: 404, title: 'Produto não encontrado' },
    })
  })

  test.each(['3084', '3016', '4360'])(
    'a resposta de /produtos/%s valida no ProdutoSchema',
    async (id) => {
      delete process.env[chaveApiBase]

      const resultado = await produto(id)

      if (resultado.tipo !== 'ok') throw new Error('esperava sucesso')
      expect(ProdutoSchema.safeParse(resultado.corpo).success).toBe(true)
    },
  )

  test('?_falha=500 devolve a falha simulada', async () => {
    delete process.env[chaveApiBase]

    expect(await produto('3084', { _falha: '500' })).toMatchObject({ tipo: 'falha', status: 500 })
  })
})

describe('GET /api/mock/produtos/{id}/relacionados', () => {
  test('/produtos/3084/relacionados devolve 4 itens do aro 17, nenhum deles o 3084', async () => {
    delete process.env[chaveApiBase]

    const itens = itensDe(await relacionados('3084'))

    expect(itens).toHaveLength(4)
    expect(itens.every((item) => item.medida.aro === '17')).toBe(true)
    expect(itens.map((item) => item.id)).not.toContain('3084')
    expect(itens.map((item) => item.id)).toEqual(['2715', '2716', '3817', '3162'])
  })

  test('relacionados de um produto sem vizinhos de aro completa com o departamento', async () => {
    delete process.env[chaveApiBase]

    const itens = itensDe(await relacionados('4360'))

    expect(itens).toHaveLength(4)
    expect(itens.every((item) => item.departamento.slug === 'pneus-para-carros')).toBe(true)
    expect(itens.map((item) => item.id)).not.toContain('4360')
    expect(itens.some((item) => /\D/.test(item.id))).toBe(false)
  })

  test('departamento com menos de 4 outros (pick-ups e SUVs) completa com os demais', async () => {
    delete process.env[chaveApiBase]

    const itens = itensDe(await relacionados('3016'))

    expect(itens).toHaveLength(4)
    expect(itens.slice(0, 2).map((item) => item.departamento.slug)).toEqual([
      'pneus-pick-ups-e-suvs',
      'pneus-pick-ups-e-suvs',
    ])
    expect(itens.map((item) => item.id)).not.toContain('3016')
  })

  test('produto inexistente devolve 404', async () => {
    delete process.env[chaveApiBase]

    expect(await relacionados('9999')).toMatchObject({ tipo: 'falha', status: 404 })
  })

  test('a resposta valida no schema de relacionados', async () => {
    delete process.env[chaveApiBase]

    const resultado = await relacionados('3084')

    if (resultado.tipo !== 'ok') throw new Error('esperava sucesso')
    expect(RelacionadosSchema.safeParse(resultado.corpo).success).toBe(true)
  })

  test('?_falha=500 e ?_atraso funcionam', async () => {
    delete process.env[chaveApiBase]

    expect(await relacionados('3084', { _falha: '500' })).toMatchObject({
      tipo: 'falha',
      status: 500,
    })
    const inicio = Date.now()
    await relacionados('3084', { _atraso: '50' })
    expect(Date.now() - inicio).toBeGreaterThanOrEqual(45)
  })
})
