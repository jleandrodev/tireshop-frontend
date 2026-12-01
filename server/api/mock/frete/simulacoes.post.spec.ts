import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { SimulacaoDeFreteSchema } from '../../../../layers/entrega/adapters/http/frete.schema'
import type { ProdutoDoFrete } from '../../../utils/mock-frete'
import { responderSimulacao } from './simulacoes.post'

// T-0414 · REQ-04-09: o mock simula prazo e frete por faixa de CEP (regra do protótipo, em
// server/utils/mock-frete.ts). Lógica pura; a rota foi conferida pelos e2e da página de produto.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')
const chaveApiBase = 'NUXT_PUBLIC_API_BASE'
const originalApiBase = process.env[chaveApiBase]

afterEach(() => {
  if (originalApiBase === undefined) delete process.env[chaveApiBase]
  else process.env[chaveApiBase] = originalApiBase
})

function produtos(): ProdutoDoFrete[] {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', '_base', 'produtos.json'), 'utf8'))
}

async function simular(
  cep: string,
  opcoes: { produtoId?: string; quantidade?: number; tipo?: string } = {},
) {
  delete process.env[chaveApiBase]
  return responderSimulacao({
    query: {},
    instancia: '/api/mock/frete/simulacoes',
    corpo: {
      cep,
      itens: [{ produtoId: opcoes.produtoId ?? '3084', quantidade: opcoes.quantidade ?? 4 }],
      tipo: opcoes.tipo ?? 'endereco',
    },
    produtos: produtos(),
  })
}

function corpo(resultado: Awaited<ReturnType<typeof simular>>) {
  if (resultado.tipo !== 'ok') throw new Error(`esperava sucesso: ${JSON.stringify(resultado)}`)
  return resultado.corpo as {
    prazo: { minimoDiasUteis: number; maximoDiasUteis: number }
    frete: { tipo: string }
    mensagem: string
    ilustrativo: boolean
  }
}

describe('POST /api/mock/frete/simulacoes', () => {
  test('CEP 80010000 com 4 unidades do 3084 (R$ 2.010,20, no Sul) devolve 2 a 4 dias e frete grátis', async () => {
    const resposta = corpo(await simular('80010000'))

    expect(resposta.prazo).toEqual({ minimoDiasUteis: 2, maximoDiasUteis: 4 })
    expect(resposta.frete.tipo).toBe('gratis')
    expect(resposta.mensagem).toBe('Chega em 2 a 4 dias úteis · Frete grátis')
  })

  test('o mesmo CEP com 1 unidade (R$ 502,55) devolve a_calcular', async () => {
    expect(corpo(await simular('80010000', { quantidade: 1 })).frete.tipo).toBe('a_calcular')
  })

  test('CEP 01310100 devolve de 3 a 5 dias', async () => {
    expect(corpo(await simular('01310100')).prazo).toEqual({
      minimoDiasUteis: 3,
      maximoDiasUteis: 5,
    })
  })

  test('CEP 60000000 devolve de 6 a 10 e a_calcular para frete grátis "Sul e Sudeste"', async () => {
    const resposta = corpo(await simular('60000000'))

    expect(resposta.prazo).toEqual({ minimoDiasUteis: 6, maximoDiasUteis: 10 })
    expect(resposta.frete.tipo).toBe('a_calcular')
  })

  test('produto com frete grátis "todo o Brasil" é grátis também fora do Sul e Sudeste', async () => {
    expect(corpo(await simular('60000000', { produtoId: '3016', quantidade: 1 })).frete.tipo).toBe(
      'gratis',
    )
  })

  test('tipo "oficina" devolve a mensagem com "na oficina conveniada"', async () => {
    expect(corpo(await simular('80010000', { tipo: 'oficina' })).mensagem).toContain(
      'na oficina conveniada',
    )
  })

  test('CEP com 7 dígitos devolve 422 com erros[0].campo = "cep"', async () => {
    const resultado = await simular('8001000')

    expect(resultado).toMatchObject({
      tipo: 'invalido',
      corpo: { status: 422, erros: [{ campo: 'cep' }] },
    })
  })

  test('00000000 devolve 422 de CEP não atendido', async () => {
    const resultado = await simular('00000000')

    expect(resultado).toMatchObject({ tipo: 'invalido', corpo: { erros: [{ campo: 'cep' }] } })
    if (resultado.tipo !== 'invalido') throw new Error('esperava 422')
    expect(resultado.corpo.erros[0]?.mensagem).toContain('Ainda não entregamos')
  })

  test('produto inexistente ou quantidade fora de 1 a 8 devolvem 422 em "itens"', async () => {
    expect(await simular('80010000', { produtoId: '9999' })).toMatchObject({
      tipo: 'invalido',
      corpo: { erros: [{ campo: 'itens' }] },
    })
    expect(await simular('80010000', { quantidade: 9 })).toMatchObject({ tipo: 'invalido' })
    expect(await simular('80010000', { tipo: 'drone' })).toMatchObject({ tipo: 'invalido' })
  })

  test('a resposta valida no SimulacaoDeFreteSchema e traz ilustrativo: true', async () => {
    const resposta = corpo(await simular('80010000'))

    expect(SimulacaoDeFreteSchema.safeParse(resposta).success).toBe(true)
    expect(resposta.ilustrativo).toBe(true)
  })
})
