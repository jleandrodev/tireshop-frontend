import { Dinheiro } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { umCarrinho, umProdutoDeCarrinho } from './__fabricas__/carrinho'
import { Carrinho, type Totais } from './carrinho'

// T-0601 · REQ-06-01, REQ-06-02, REQ-06-03 (docs/domain/carrinho.md): o agregado é imutável —
// cada intenção devolve um `Result` com um novo `Carrinho`, nunca muta o atual. O cálculo de
// preço é do servidor (fora do escopo): por isso não existe método que some preço.

function dinheiro(centavos: number): Dinheiro {
  const resultado = Dinheiro.deCentavos(centavos)
  if (!resultado.ok) throw new Error('dinheiro de prova inválido')
  return resultado.valor
}

function umasTotais(sobrescritas: Partial<Totais> = {}): Totais {
  return {
    aVista: dinheiro(100510),
    parcelado: { total: dinheiro(105800), parcelas: 12, valorParcela: dinheiro(8817) },
    quantidade: 2,
    ...sobrescritas,
  }
}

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

  test('Carrinho.de(itens, totais) reconstrói o carrinho a partir da API; itens() e totais() expõem os dois', () => {
    const produtoA = umProdutoDeCarrinho({ id: '1' })
    const produtoB = umProdutoDeCarrinho({ id: '2' })
    const totais = umasTotais()
    const itens = [
      { produto: produtoA, quantidade: 2, subtotalAVista: dinheiro(100510) },
      { produto: produtoB, quantidade: 1, subtotalAVista: dinheiro(50000) },
    ]

    const carrinho = Carrinho.de(itens, totais)

    expect(carrinho.itens()).toEqual(itens)
    expect(carrinho.totais()).toBe(totais)
    expect(carrinho.quantidadeTotal()).toBe(3)
  })

  test('itens() de um carrinho vazio devolve lista vazia; vazio() não tem totais da API', () => {
    expect(umCarrinho().itens()).toEqual([])
    expect(umCarrinho().totais()).toBeUndefined()
  })

  test('adicionar, alterarQuantidade e remover preservam os totais recebidos da API', () => {
    const produto = umProdutoDeCarrinho()
    const totais = umasTotais()
    const comApi = Carrinho.de([], totais)

    const comItem = comApi.adicionar(produto)
    if (!comItem.ok) throw new Error('esperava sucesso')
    expect(comItem.valor.totais()).toBe(totais)

    const comQuantidadeAlterada = comItem.valor.alterarQuantidade(produto.id, 3)
    if (!comQuantidadeAlterada.ok) throw new Error('esperava sucesso')
    expect(comQuantidadeAlterada.valor.totais()).toBe(totais)

    const semItem = comQuantidadeAlterada.valor.remover(produto.id)
    if (!semItem.ok) throw new Error('esperava sucesso')
    expect(semItem.valor.totais()).toBe(totais)
  })
})
