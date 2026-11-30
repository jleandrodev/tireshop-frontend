import { erroDeRede } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { umCarrinho, umProdutoDeCarrinho } from '../domain/__fabricas__/carrinho'
import { criarCarrinhoRepositoryFalso } from './__falsos__/carrinho-repository-falso'
import { adicionarAoCarrinho } from './adicionar-ao-carrinho'

// T-0602 · REQ-06-02, REQ-06-05 (docs/domain/carrinho.md): confere disponibilidade antes de
// qualquer chamada à porta; usa o próprio agregado `Carrinho` (T-0601) pra saber quanto cabe do
// pedido, e manda só esse tanto pra porta (nunca passa de 8).

describe('adicionarAoCarrinho', () => {
  test('com o produto 3084 e quantidade 1, chama adicionar("3084", 1) e devolve o carrinho recebido', async () => {
    const produto = umProdutoDeCarrinho()
    const repositorio = criarCarrinhoRepositoryFalso()
    const carrinhoRecebido = umCarrinho()
    repositorio.programarSucesso(carrinhoRecebido)

    const resultado = await adicionarAoCarrinho(repositorio, produto, 1)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor).toBe(carrinhoRecebido)
    expect(repositorio.chamadas).toContainEqual({
      metodo: 'adicionar',
      produtoId: '3084',
      quantidade: 1,
    })
  })

  test('sem informar a quantidade, adiciona 1', async () => {
    const produto = umProdutoDeCarrinho()
    const repositorio = criarCarrinhoRepositoryFalso()
    repositorio.programarSucesso(umCarrinho())

    await adicionarAoCarrinho(repositorio, produto)

    expect(repositorio.chamadas).toContainEqual({
      metodo: 'adicionar',
      produtoId: '3084',
      quantidade: 1,
    })
  })

  test('produto sem estoque devolve ProdutoIndisponivel e não chama a porta', async () => {
    const produto = umProdutoDeCarrinho({ disponibilidade: 'sem_estoque' })
    const repositorio = criarCarrinhoRepositoryFalso()

    const resultado = await adicionarAoCarrinho(repositorio, produto)

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro).toEqual({ tipo: 'ProdutoIndisponivel' })
    expect(repositorio.chamadas).toHaveLength(0)
  })

  test('com 8 unidades do produto no carrinho atual, devolve QuantidadeInvalida e não chama adicionar', async () => {
    const produto = umProdutoDeCarrinho()
    const comOito = umCarrinho().adicionar(produto, 8)
    if (!comOito.ok) throw new Error('esperava sucesso')
    const repositorio = criarCarrinhoRepositoryFalso()
    repositorio.programarSucesso(comOito.valor)

    const resultado = await adicionarAoCarrinho(repositorio, produto)

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro).toEqual({ tipo: 'QuantidadeInvalida', motivo: 'maximo' })
    expect(repositorio.chamadas).toEqual([{ metodo: 'obter' }])
  })

  test('com 7 no carrinho e pedido de 2, chama a porta com 1 (só o que cabe)', async () => {
    const produto = umProdutoDeCarrinho()
    const comSete = umCarrinho().adicionar(produto, 7)
    if (!comSete.ok) throw new Error('esperava sucesso')
    const repositorio = criarCarrinhoRepositoryFalso()
    repositorio.programarSucesso(comSete.valor)

    await adicionarAoCarrinho(repositorio, produto, 2)

    expect(repositorio.chamadas).toContainEqual({
      metodo: 'adicionar',
      produtoId: '3084',
      quantidade: 1,
    })
  })

  test('erro da porta ao obter o carrinho atual sai como falha, sem lançar', async () => {
    const produto = umProdutoDeCarrinho()
    const repositorio = criarCarrinhoRepositoryFalso()
    repositorio.programarFalha(erroDeRede('sem conexão'))

    const resultado = await adicionarAoCarrinho(repositorio, produto)

    expect(resultado.ok).toBe(false)
  })
})
