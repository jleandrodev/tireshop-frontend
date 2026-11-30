import { erroDeValidacao, naoEncontrado } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { umCarrinho } from '../domain/__fabricas__/carrinho'
import { criarCarrinhoRepositoryFalso } from './__falsos__/carrinho-repository-falso'
import { alterarQuantidade } from './alterar-quantidade'
import { removerDoCarrinho } from './remover-do-carrinho'

// T-0603 · REQ-06-03 (docs/domain/carrinho.md): `alterarQuantidade` valida localmente antes de
// chamar a porta (mesma regra do agregado, T-0601); `removerDoCarrinho` só repassa.

describe('alterarQuantidade', () => {
  test('alterarQuantidade("3084", 3) chama alterar("3084", 3) e devolve o carrinho recebido', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()
    const carrinhoRecebido = umCarrinho()
    repositorio.programarSucesso(carrinhoRecebido)

    const resultado = await alterarQuantidade(repositorio, '3084', 3)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor).toBe(carrinhoRecebido)
    expect(repositorio.chamadas).toContainEqual({
      metodo: 'alterar',
      produtoId: '3084',
      quantidade: 3,
    })
  })

  test('quantidade 0 ou 9 devolve QuantidadeInvalida e não chama a porta', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()

    for (const quantidade of [0, 9]) {
      const resultado = await alterarQuantidade(repositorio, '3084', quantidade)
      if (resultado.ok) throw new Error(`esperava falha para ${quantidade}`)
      expect(resultado.erro.tipo).toBe('QuantidadeInvalida')
    }
    expect(repositorio.chamadas).toHaveLength(0)
  })

  test('ErroDeValidacao da porta (422) é repassado com a mensagem do servidor', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()
    const erro = erroDeValidacao([{ campo: 'quantidade', mensagem: 'estoque insuficiente' }])
    repositorio.programarFalha(erro)

    const resultado = await alterarQuantidade(repositorio, '3084', 3)

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro).toEqual(erro)
  })

  test('NaoEncontrado da porta (produto que não está no carrinho) sai como falha, sem lançar', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()
    repositorio.programarFalha(naoEncontrado('Item do carrinho'))

    const resultado = await alterarQuantidade(repositorio, '3084', 3)

    expect(resultado.ok).toBe(false)
  })
})

describe('removerDoCarrinho', () => {
  test('removerDoCarrinho("3084") chama remover("3084") e devolve o carrinho recebido', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()
    const carrinhoRecebido = umCarrinho()
    repositorio.programarSucesso(carrinhoRecebido)

    const resultado = await removerDoCarrinho(repositorio, '3084')

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor).toBe(carrinhoRecebido)
    expect(repositorio.chamadas).toContainEqual({ metodo: 'remover', produtoId: '3084' })
  })

  test('remover o último item devolve o carrinho vazio, como sucesso', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()
    repositorio.programarSucesso(umCarrinho())

    const resultado = await removerDoCarrinho(repositorio, '3084')

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.estaVazio()).toBe(true)
  })
})
