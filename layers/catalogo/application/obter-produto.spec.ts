import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { umProduto } from '../domain/__fabricas__/produto'
import { criarProdutoRepositoryFalso } from './__falsos__/produto-repository-falso'
import { criarObterProduto } from './obter-produto'

// T-0403 · REQ-04-01, REQ-04-24 (docs/domain/catalogo.md): o caso de uso da página de produto.

describe('obterProduto', () => {
  test('devolve o produto pelo código "3084"', async () => {
    const produtos = criarProdutoRepositoryFalso()
    const produto = umProduto()
    produtos.programarProduto(produto)

    const resultado = await criarObterProduto(produtos)('3084')

    expect(resultado).toEqual({ ok: true, valor: produto })
    expect(produtos.chamadasDeObter).toEqual(['3084'])
  })

  test.each([[''], ['   ']])(
    'código vazio ou só com espaços (%p) devolve ProdutoNaoEncontrado sem chamar a porta',
    async (codigo) => {
      const produtos = criarProdutoRepositoryFalso()

      const resultado = await criarObterProduto(produtos)(codigo)

      expect(resultado.ok).toBe(false)
      if (resultado.ok) throw new Error('esperava falha')
      expect(resultado.erro.tipo).toBe('ProdutoNaoEncontrado')
      expect(produtos.chamadasDeObter).toEqual([])
    },
  )

  test('código inexistente ("9999") devolve ProdutoNaoEncontrado', async () => {
    const produtos = criarProdutoRepositoryFalso()
    produtos.programarProduto(umProduto())

    const resultado = await criarObterProduto(produtos)('9999')

    expect(resultado).toEqual({ ok: false, erro: { tipo: 'ProdutoNaoEncontrado', id: '9999' } })
  })

  test('erro de rede da porta sai como Result de falha, sem lançar', async () => {
    const produtos = criarProdutoRepositoryFalso()
    produtos.programarFalhaDeObter(erroDeRede('tempo esgotado'))

    const resultado = await criarObterProduto(produtos)('3084')

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })
})
