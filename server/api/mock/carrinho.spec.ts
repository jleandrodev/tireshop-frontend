import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { responderObterCarrinho } from './carrinho.get'
import { responderAdicionarItem } from './carrinho/itens.post'
import { responderAlterarItem } from './carrinho/itens/[id].patch'
import { responderRemoverItem } from './carrinho/itens/[id].delete'
import { CarrinhoSchema } from '../../../layers/carrinho/adapters/http/carrinho.schema'
import type { ProdutoDoMock } from '../../utils/mock-carrinho'

// T-0606 · REQ-06-06 (docs/domain/carrinho.md): o mock guarda um carrinho em memória por sessão
// (a chave é o id de sessão, não um cookie de verdade — a rota, em `defineEventHandler`, lê e
// grava o cookie HttpOnly; aqui só a lógica pura é testada, mesmo padrão de `responderNewsletter`,
// T-0217). Reiniciar o processo zera `SESSOES` (server/utils/mock-carrinho.ts) — não testável em
// unidade, é uma propriedade de módulo-em-memória, não de comportamento.

const raiz = join(import.meta.dirname, '..', '..', '..')

function produtosBase(): ProdutoDoMock[] {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', '_base', 'produtos.json'), 'utf8'))
}

async function novaSessao() {
  const resultado = await responderObterCarrinho({
    query: {},
    instancia: '/api/mock/carrinho',
    sessaoId: undefined,
    produtos: produtosBase(),
  })
  if (resultado.tipo !== 'ok') throw new Error('esperava sucesso')
  return resultado.sessaoId
}

describe('responderObterCarrinho', () => {
  test('sem cookie (sessaoId undefined) devolve 200 com o carrinho vazio e uma nova sessaoId', async () => {
    const resultado = await responderObterCarrinho({
      query: {},
      instancia: '/api/mock/carrinho',
      sessaoId: undefined,
      produtos: produtosBase(),
    })

    if (resultado.tipo !== 'ok') throw new Error('esperava sucesso')
    expect(resultado.sessaoId).toBeTruthy()
    expect(CarrinhoSchema.safeParse(resultado.corpo).success).toBe(true)
    expect((resultado.corpo as { itens: unknown[] }).itens).toEqual([])
  })

  test('com sessaoId existente, devolve a mesma sessaoId (não cria outra)', async () => {
    const sessaoId = await novaSessao()

    const resultado = await responderObterCarrinho({
      query: {},
      instancia: '/api/mock/carrinho',
      sessaoId,
      produtos: produtosBase(),
    })

    if (resultado.tipo !== 'ok') throw new Error('esperava sucesso')
    expect(resultado.sessaoId).toBe(sessaoId)
  })

  test('?_falha=500 funciona', async () => {
    const resultado = await responderObterCarrinho({
      query: { _falha: '500' },
      instancia: '/api/mock/carrinho',
      sessaoId: undefined,
      produtos: produtosBase(),
    })

    expect(resultado.tipo).toBe('falha')
  })
})

describe('responderAdicionarItem', () => {
  test('produto 3084, quantidade 2: devolve um item e os totais de carrinho.json', async () => {
    const sessaoId = await novaSessao()

    const resultado = await responderAdicionarItem({
      query: {},
      instancia: '/api/mock/carrinho/itens',
      sessaoId,
      corpo: { produtoId: '3084', quantidade: 2 },
      produtos: produtosBase(),
    })

    if (resultado.tipo !== 'ok') throw new Error('esperava sucesso: ' + JSON.stringify(resultado))
    expect(CarrinhoSchema.safeParse(resultado.corpo).success).toBe(true)
    const corpo = resultado.corpo as {
      itens: unknown[]
      totais: {
        aVista: { centavos: number }
        parcelado: { total: { centavos: number }; valorParcela: { centavos: number } }
      }
    }
    expect(corpo.itens).toHaveLength(1)
    expect(corpo.totais.aVista.centavos).toBe(100510)
    expect(corpo.totais.parcelado.total.centavos).toBe(105800)
    expect(corpo.totais.parcelado.valorParcela.centavos).toBe(8817)
  })

  test('um segundo POST do mesmo produto soma na mesma linha; passar de 8 devolve 422 em quantidade', async () => {
    const sessaoId = await novaSessao()
    await responderAdicionarItem({
      query: {},
      instancia: '/api/mock/carrinho/itens',
      sessaoId,
      corpo: { produtoId: '3084', quantidade: 7 },
      produtos: produtosBase(),
    })

    const segundo = await responderAdicionarItem({
      query: {},
      instancia: '/api/mock/carrinho/itens',
      sessaoId,
      corpo: { produtoId: '3084', quantidade: 1 },
      produtos: produtosBase(),
    })
    if (segundo.tipo !== 'ok') throw new Error('esperava sucesso')
    const corpoSomado = segundo.corpo as { itens: Array<{ quantidade: number }> }
    expect(corpoSomado.itens).toHaveLength(1)
    expect(corpoSomado.itens[0]?.quantidade).toBe(8)

    const terceiro = await responderAdicionarItem({
      query: {},
      instancia: '/api/mock/carrinho/itens',
      sessaoId,
      corpo: { produtoId: '3084', quantidade: 1 },
      produtos: produtosBase(),
    })
    if (terceiro.tipo !== 'invalido') throw new Error('esperava 422')
    expect(terceiro.corpo.status).toBe(422)
    expect(terceiro.corpo.erros[0]?.campo).toBe('quantidade')
  })

  test('produto inexistente (9999) devolve 404', async () => {
    const sessaoId = await novaSessao()

    const resultado = await responderAdicionarItem({
      query: {},
      instancia: '/api/mock/carrinho/itens',
      sessaoId,
      corpo: { produtoId: '9999', quantidade: 1 },
      produtos: produtosBase(),
    })

    if (resultado.tipo !== 'nao_encontrado') throw new Error('esperava 404')
    expect(resultado.corpo.status).toBe(404)
  })

  test('produto sem estoque (4360-sem-estoque) devolve 422 com o campo produtoId', async () => {
    const sessaoId = await novaSessao()

    const resultado = await responderAdicionarItem({
      query: {},
      instancia: '/api/mock/carrinho/itens',
      sessaoId,
      corpo: { produtoId: '4360-sem-estoque', quantidade: 1 },
      produtos: produtosBase(),
    })

    if (resultado.tipo !== 'invalido') throw new Error('esperava 422')
    expect(resultado.corpo.erros[0]?.campo).toBe('produtoId')
  })

  test('?_falha=500 funciona', async () => {
    const resultado = await responderAdicionarItem({
      query: { _falha: '500' },
      instancia: '/api/mock/carrinho/itens',
      sessaoId: undefined,
      corpo: { produtoId: '3084', quantidade: 1 },
      produtos: produtosBase(),
    })

    expect(resultado.tipo).toBe('falha')
  })
})

describe('responderAlterarItem', () => {
  test('com 3, define a quantidade em 3', async () => {
    const sessaoId = await novaSessao()
    await responderAdicionarItem({
      query: {},
      instancia: '/api/mock/carrinho/itens',
      sessaoId,
      corpo: { produtoId: '3084', quantidade: 1 },
      produtos: produtosBase(),
    })

    const resultado = await responderAlterarItem({
      query: {},
      instancia: '/api/mock/carrinho/itens/3084',
      sessaoId,
      produtoId: '3084',
      corpo: { quantidade: 3 },
      produtos: produtosBase(),
    })

    if (resultado.tipo !== 'ok') throw new Error('esperava sucesso')
    const corpo = resultado.corpo as { itens: Array<{ quantidade: number }> }
    expect(corpo.itens[0]?.quantidade).toBe(3)
  })

  test('com 0 ou 9, devolve 422', async () => {
    const sessaoId = await novaSessao()
    await responderAdicionarItem({
      query: {},
      instancia: '/api/mock/carrinho/itens',
      sessaoId,
      corpo: { produtoId: '3084', quantidade: 1 },
      produtos: produtosBase(),
    })

    for (const quantidade of [0, 9]) {
      const resultado = await responderAlterarItem({
        query: {},
        instancia: '/api/mock/carrinho/itens/3084',
        sessaoId,
        produtoId: '3084',
        corpo: { quantidade },
        produtos: produtosBase(),
      })
      if (resultado.tipo !== 'invalido') throw new Error(`esperava 422 para ${quantidade}`)
      expect(resultado.corpo.erros[0]?.campo).toBe('quantidade')
    }
  })

  test('item que não está no carrinho devolve 404', async () => {
    const sessaoId = await novaSessao()

    const resultado = await responderAlterarItem({
      query: {},
      instancia: '/api/mock/carrinho/itens/3084',
      sessaoId,
      produtoId: '3084',
      corpo: { quantidade: 3 },
      produtos: produtosBase(),
    })

    if (resultado.tipo !== 'nao_encontrado') throw new Error('esperava 404')
    expect(resultado.corpo.status).toBe(404)
  })

  test('?_falha=500 funciona', async () => {
    const resultado = await responderAlterarItem({
      query: { _falha: '500' },
      instancia: '/api/mock/carrinho/itens/3084',
      sessaoId: undefined,
      produtoId: '3084',
      corpo: { quantidade: 3 },
      produtos: produtosBase(),
    })

    expect(resultado.tipo).toBe('falha')
  })
})

describe('responderRemoverItem', () => {
  test('remove o item e devolve o carrinho', async () => {
    const sessaoId = await novaSessao()
    await responderAdicionarItem({
      query: {},
      instancia: '/api/mock/carrinho/itens',
      sessaoId,
      corpo: { produtoId: '3084', quantidade: 1 },
      produtos: produtosBase(),
    })

    const resultado = await responderRemoverItem({
      query: {},
      instancia: '/api/mock/carrinho/itens/3084',
      sessaoId,
      produtoId: '3084',
      produtos: produtosBase(),
    })

    if (resultado.tipo !== 'ok') throw new Error('esperava sucesso')
    expect(CarrinhoSchema.safeParse(resultado.corpo).success).toBe(true)
    expect((resultado.corpo as { itens: unknown[] }).itens).toEqual([])
  })

  test('item que não está no carrinho devolve 404', async () => {
    const sessaoId = await novaSessao()

    const resultado = await responderRemoverItem({
      query: {},
      instancia: '/api/mock/carrinho/itens/3084',
      sessaoId,
      produtoId: '3084',
      produtos: produtosBase(),
    })

    if (resultado.tipo !== 'nao_encontrado') throw new Error('esperava 404')
    expect(resultado.corpo.status).toBe(404)
  })

  test('?_falha=500 funciona', async () => {
    const resultado = await responderRemoverItem({
      query: { _falha: '500' },
      instancia: '/api/mock/carrinho/itens/3084',
      sessaoId: undefined,
      produtoId: '3084',
      produtos: produtosBase(),
    })

    expect(resultado.tipo).toBe('falha')
  })
})

describe('isolamento por sessão', () => {
  test('duas sessões não enxergam o carrinho uma da outra', async () => {
    const sessaoA = await novaSessao()
    const sessaoB = await novaSessao()
    expect(sessaoA).not.toBe(sessaoB)

    await responderAdicionarItem({
      query: {},
      instancia: '/api/mock/carrinho/itens',
      sessaoId: sessaoA,
      corpo: { produtoId: '3084', quantidade: 1 },
      produtos: produtosBase(),
    })

    const resultadoB = await responderObterCarrinho({
      query: {},
      instancia: '/api/mock/carrinho',
      sessaoId: sessaoB,
      produtos: produtosBase(),
    })

    if (resultadoB.tipo !== 'ok') throw new Error('esperava sucesso')
    expect((resultadoB.corpo as { itens: unknown[] }).itens).toEqual([])
  })
})
