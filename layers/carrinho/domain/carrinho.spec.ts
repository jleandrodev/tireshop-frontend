import { describe, expect, test } from 'vitest'
import { umCarrinho, umProdutoDeCarrinho } from './__fabricas__/carrinho'
import { Carrinho } from './carrinho'

// T-0601 · REQ-06-01, REQ-06-02, REQ-06-03 (docs/domain/carrinho.md): o agregado é imutável —
// cada intenção devolve um `Result` com um novo `Carrinho`, nunca muta o atual. O cálculo de
// preço é do servidor (fora do escopo): por isso não existe método que some preço.

describe('Carrinho', () => {
  test('sem itens: estaVazio() verdadeiro e quantidadeTotal() igual a 0', () => {
    const carrinho = umCarrinho()

    expect(carrinho.estaVazio()).toBe(true)
    expect(carrinho.quantidadeTotal()).toBe(0)
  })

  test('adicionar(produto) em carrinho vazio cria um item com quantidade 1', () => {
    const carrinho = umCarrinho()
    const produto = umProdutoDeCarrinho()

    const resultado = carrinho.adicionar(produto)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.estaVazio()).toBe(false)
    expect(resultado.valor.quantidadeTotal()).toBe(1)
  })

  test('adicionar do mesmo produto soma na mesma linha (2 + 1 = 3), sem criar segundo item', () => {
    const produto = umProdutoDeCarrinho()
    const comDois = umCarrinho().adicionar(produto, 2)
    if (!comDois.ok) throw new Error('esperava sucesso')

    const resultado = comDois.valor.adicionar(produto, 1)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.quantidadeTotal()).toBe(3)
  })

  test('com 7 unidades, adicionar(produto, 2) fica com 8 (só o que coube, sem falhar)', () => {
    const produto = umProdutoDeCarrinho()
    const comSete = umCarrinho().adicionar(produto, 7)
    if (!comSete.ok) throw new Error('esperava sucesso')

    const resultado = comSete.valor.adicionar(produto, 2)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.quantidadeTotal()).toBe(8)
  })

  test('com 8 unidades, adicionar(produto) devolve QuantidadeInvalida com o motivo "maximo"', () => {
    const produto = umProdutoDeCarrinho()
    const comOito = umCarrinho().adicionar(produto, 8)
    if (!comOito.ok) throw new Error('esperava sucesso')

    const resultado = comOito.valor.adicionar(produto)

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro).toEqual({ tipo: 'QuantidadeInvalida', motivo: 'maximo' })
  })

  test('alterarQuantidade(id, 5) define 5', () => {
    const produto = umProdutoDeCarrinho()
    const comUm = umCarrinho().adicionar(produto)
    if (!comUm.ok) throw new Error('esperava sucesso')

    const resultado = comUm.valor.alterarQuantidade(produto.id, 5)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.quantidadeTotal()).toBe(5)
  })

  test('alterarQuantidade com 0, 9 ou 2,5 devolve QuantidadeInvalida', () => {
    const produto = umProdutoDeCarrinho()
    const comUm = umCarrinho().adicionar(produto)
    if (!comUm.ok) throw new Error('esperava sucesso')

    for (const quantidade of [0, 9, 2.5]) {
      const resultado = comUm.valor.alterarQuantidade(produto.id, quantidade)
      if (resultado.ok) throw new Error(`esperava falha para ${quantidade}`)
      expect(resultado.erro.tipo).toBe('QuantidadeInvalida')
    }
  })

  test('alterarQuantidade e remover de produto que não está no carrinho devolvem falha, sem lançar', () => {
    const carrinho = umCarrinho()

    const resultadoAlterar = carrinho.alterarQuantidade('nao-existe', 3)
    const resultadoRemover = carrinho.remover('nao-existe')

    expect(resultadoAlterar.ok).toBe(false)
    expect(resultadoRemover.ok).toBe(false)
  })

  test('remover(id) tira o item; removido o último, o carrinho fica vazio', () => {
    const produto = umProdutoDeCarrinho()
    const comUm = umCarrinho().adicionar(produto)
    if (!comUm.ok) throw new Error('esperava sucesso')

    const resultado = comUm.valor.remover(produto.id)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.estaVazio()).toBe(true)
  })

  test('quantidadeTotal() soma as quantidades dos itens (2 + 4 = 6)', () => {
    const produtoA = umProdutoDeCarrinho({ id: '1' })
    const produtoB = umProdutoDeCarrinho({ id: '2' })
    const comA = umCarrinho().adicionar(produtoA, 2)
    if (!comA.ok) throw new Error('esperava sucesso')
    const comAB = comA.valor.adicionar(produtoB, 4)
    if (!comAB.ok) throw new Error('esperava sucesso')

    expect(comAB.valor.quantidadeTotal()).toBe(6)
  })

  test('não existe método que some preço', () => {
    expect((Carrinho.prototype as unknown as Record<string, unknown>).total).toBeUndefined()
    expect((Carrinho.prototype as unknown as Record<string, unknown>).somarPreco).toBeUndefined()
  })
})
