import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarProdutoRepositoryFalso } from './__falsos__/produto-repository-falso'
import { criarCompararProdutos } from './comparar-produtos'
import {
  um3026ParaComparar,
  um3084ParaComparar,
  um4223ParaComparar,
} from '../domain/__fabricas__/comparacao'

// T-0805 · REQ-08-01, REQ-08-17: o caso de uso do Comparar, com o `ProdutoRepositoryFalso`.

function repositorioCom3Produtos() {
  const repositorio = criarProdutoRepositoryFalso()
  // Programados fora da ordem pedida: o falso devolve na ordem em que foram programados.
  repositorio.programarProduto(um4223ParaComparar())
  repositorio.programarProduto(um3084ParaComparar())
  repositorio.programarProduto(um3026ParaComparar())
  return repositorio
}

describe('compararProdutos', () => {
  test('com 3084, 3026 e 4223, devolve os três Produto na ordem pedida, mesmo que a porta devolva em outra', async () => {
    const repositorio = repositorioCom3Produtos()

    const resultado = await criarCompararProdutos(repositorio)(['3084', '3026', '4223'])

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.produtos.map((produto) => produto.id)).toEqual(['3084', '3026', '4223'])
    expect(resultado.valor.naoEncontrados).toEqual([])
    expect(repositorio.chamadasDePorIds).toEqual([['3084', '3026', '4223']])
  })

  test('com 1 código, devolve ComparacaoInsuficiente e não chama a porta', async () => {
    const repositorio = repositorioCom3Produtos()

    const resultado = await criarCompararProdutos(repositorio)(['3084', '3084', ' '])

    expect(resultado).toEqual({
      ok: false,
      erro: { tipo: 'ComparacaoInsuficiente', minimo: 2 },
    })
    expect(repositorio.chamadasDePorIds).toEqual([])
  })

  test('nunca pede mais de 4 códigos à porta', async () => {
    const repositorio = repositorioCom3Produtos()

    await criarCompararProdutos(repositorio)(['3084', '3026', '4223', '3343', '2216'])

    expect(repositorio.chamadasDePorIds).toEqual([['3084', '3026', '4223', '3343']])
  })

  test('código que a porta não devolve (9999) entra em naoEncontrados, e os outros vêm normalmente', async () => {
    const repositorio = repositorioCom3Produtos()

    const resultado = await criarCompararProdutos(repositorio)(['3084', '9999', '4223'])

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.produtos.map((produto) => produto.id)).toEqual(['3084', '4223'])
    expect(resultado.valor.naoEncontrados).toEqual(['9999'])
  })

  test('se sobrar só 1 produto, devolve sucesso com 1', async () => {
    const repositorio = repositorioCom3Produtos()

    const resultado = await criarCompararProdutos(repositorio)(['3084', '9999'])

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.produtos.map((produto) => produto.id)).toEqual(['3084'])
    expect(resultado.valor.naoEncontrados).toEqual(['9999'])
  })

  test('erro de rede sai como Result de falha, sem lançar', async () => {
    const repositorio = repositorioCom3Produtos()
    repositorio.programarFalhaDePorIds(erroDeRede('tempo esgotado'))

    const resultado = await criarCompararProdutos(repositorio)(['3084', '3026'])

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })
})
