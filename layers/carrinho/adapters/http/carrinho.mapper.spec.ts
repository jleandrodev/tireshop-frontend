import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Dinheiro } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import type { Carrinho } from '../../domain/carrinho'
import { paraCarrinho } from './carrinho.mapper'
import { CarrinhoSchema } from './carrinho.schema'

// T-0604 · REQ-06-04, REQ-06-05 (docs/api/openapi.yaml, Carrinho): o schema confere o contrato
// inteiro (inclusive o produto embutido, via `lerProdutoResumo`); o mapper só traduz pro agregado.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')

function fixture(nome: string): unknown {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', `${nome}.json`), 'utf8'))
}

function dinheiro(centavos: number): Dinheiro {
  const resultado = Dinheiro.deCentavos(centavos)
  if (!resultado.ok) throw new Error('dinheiro de prova inválido')
  return resultado.valor
}

function mapear(dado: unknown): Carrinho {
  const dto = CarrinhoSchema.parse(dado)
  const resultado = paraCarrinho(dto)
  if (!resultado.ok) throw new Error('esperava sucesso: ' + JSON.stringify(resultado.erro))
  return resultado.valor
}

describe('CarrinhoSchema', () => {
  test('carrinho.json e carrinho-vazio.json validam no schema', () => {
    expect(CarrinhoSchema.safeParse(fixture('carrinho')).success).toBe(true)
    expect(CarrinhoSchema.safeParse(fixture('carrinho-vazio')).success).toBe(true)
  })

  test('quantidade 0, 9 ou fracionada é recusada, com o caminho itens.0.quantidade', () => {
    for (const quantidade of [0, 9, 2.5]) {
      const item = fixture('carrinho') as { itens: Array<Record<string, unknown>> }
      item.itens[0]!.quantidade = quantidade

      const resultado = CarrinhoSchema.safeParse(item)

      expect(resultado.success).toBe(false)
      if (resultado.success) throw new Error(`esperava falha para ${quantidade}`)
      expect(resultado.error.issues[0]?.path.join('.')).toBe('itens.0.quantidade')
    }
  })

  test('total com centavos não inteiro é recusado', () => {
    const dado = fixture('carrinho') as { totais: { aVista: { centavos: number } } }
    dado.totais.aVista.centavos = 100.5

    expect(CarrinhoSchema.safeParse(dado).success).toBe(false)
  })

  test('campo desconhecido é ignorado', () => {
    const dado = fixture('carrinho-vazio') as Record<string, unknown>
    dado.campoQueNaoExiste = 'valor qualquer'

    expect(CarrinhoSchema.safeParse(dado).success).toBe(true)
  })
})

describe('paraCarrinho', () => {
  test('carrinho.json vira um Carrinho com um item do produto 3084 e quantidade 2', () => {
    const carrinho = mapear(fixture('carrinho'))

    expect(carrinho.estaVazio()).toBe(false)
    expect(carrinho.quantidadeTotal()).toBe(2)
    expect(carrinho.itens()).toHaveLength(1)
    expect(carrinho.itens()[0]?.produto.id).toBe('3084')
    expect(carrinho.itens()[0]?.quantidade).toBe(2)
  })

  test('os totais viram Dinheiro: à vista de 100510, parcelado de 105800 em 12 parcelas de 8817', () => {
    const carrinho = mapear(fixture('carrinho'))
    const totais = carrinho.totais()

    if (!totais) throw new Error('esperava totais')
    expect(totais.aVista.igual(dinheiro(100510))).toBe(true)
    expect(totais.parcelado.total.igual(dinheiro(105800))).toBe(true)
    expect(totais.parcelado.parcelas).toBe(12)
    expect(totais.parcelado.valorParcela.igual(dinheiro(8817))).toBe(true)
  })

  test('o item do carrinho traz o subtotalAVista como Dinheiro', () => {
    const carrinho = mapear(fixture('carrinho'))

    expect(carrinho.itens()[0]?.subtotalAVista?.igual(dinheiro(100510))).toBe(true)
  })

  test('carrinho-vazio.json vira um carrinho vazio, com totais zerados', () => {
    const carrinho = mapear(fixture('carrinho-vazio'))
    const totais = carrinho.totais()

    expect(carrinho.estaVazio()).toBe(true)
    if (!totais) throw new Error('esperava totais')
    expect(totais.quantidade).toBe(0)
    expect(totais.aVista.igual(dinheiro(0))).toBe(true)
  })

  test('o produto do item é lido com o leitor publicado pelo Catálogo e chega como ProdutoResumo', () => {
    const carrinho = mapear(fixture('carrinho'))
    const produto = carrinho.itens()[0]?.produto

    expect(produto?.nome).toBe(
      'Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V (Pneu Original Hyundai i30 e VW Golf)',
    )
    expect(produto?.disponibilidade).toBe('em_estoque')
  })
})
