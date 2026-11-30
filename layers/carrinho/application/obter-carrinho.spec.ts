import { erroDeRede } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { umCarrinho } from '../domain/__fabricas__/carrinho'
import { criarCarrinhoRepositoryFalso } from './__falsos__/carrinho-repository-falso'
import { obterCarrinho } from './obter-carrinho'

// T-0602 · REQ-06-02, REQ-06-05 (docs/domain/carrinho.md): só repassa a porta, mesmo padrão de
// `obterCategoria` (Catálogo, T-0307).

describe('obterCarrinho', () => {
  test('devolve o carrinho da porta; sessão nova vem vazio, como sucesso', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()
    const carrinho = umCarrinho()
    repositorio.programarSucesso(carrinho)

    const resultado = await obterCarrinho(repositorio)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor).toBe(carrinho)
    expect(resultado.valor.estaVazio()).toBe(true)
  })

  test('erro da porta sai como Result de falha, sem lançar', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()
    repositorio.programarFalha(erroDeRede('sem conexão'))

    const resultado = await obterCarrinho(repositorio)

    expect(resultado.ok).toBe(false)
  })
})
