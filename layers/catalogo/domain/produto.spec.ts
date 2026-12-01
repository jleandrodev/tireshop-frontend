import { describe, expect, test } from 'vitest'
import { IndiceCarga, IndiceVelocidade } from './indices'
import { Produto } from './produto'
import { umProduto, umProdutoComGiro, umProdutoSemEstoque } from './__fabricas__/produto'

// T-0401 · REQ-04-03, REQ-04-04, REQ-04-15, REQ-04-20 (docs/domain/catalogo.md): o `Produto`
// completo responde o que a página pode mostrar — a tela não decide por disponibilidade sozinha.

describe('Produto: disponibilidade', () => {
  test('em estoque: podeComprar() e mostraPreco() verdadeiros', () => {
    const produto = umProduto()

    expect(produto.podeComprar()).toBe(true)
    expect(produto.mostraPreco()).toBe(true)
  })

  test('sem estoque: podeComprar() e mostraPreco() falsos, e previsaoChegada existe', () => {
    const produto = umProdutoSemEstoque()

    expect(produto.podeComprar()).toBe(false)
    expect(produto.mostraPreco()).toBe(false)
    expect(produto.previsaoChegada).toBe('2026-12-12')
  })
})

describe('Produto: galeria e selos', () => {
  test('abreNoGiro() é verdadeiro só quando há giro 360°', () => {
    expect(umProdutoComGiro().abreNoGiro()).toBe(true)
    expect(umProduto().abreNoGiro()).toBe(false)
  })

  test('temSeloOriginal() é verdadeiro com originalDe "Hyundai i30 e VW Golf" e falso sem ele', () => {
    expect(umProduto({ originalDe: 'Hyundai i30 e VW Golf' }).temSeloOriginal()).toBe(true)
    expect(umProduto({ originalDe: undefined }).temSeloOriginal()).toBe(false)
  })

  test('temAvaliacao() acompanha a nota', () => {
    expect(umProduto().temAvaliacao()).toBe(true)
    expect(umProduto({ nota: undefined, totalAvaliacoes: undefined }).temAvaliacao()).toBe(false)
  })

  test('temAvaliacao() é falso com total 0, mesmo com nota (CA-07-07)', () => {
    expect(umProduto({ nota: 5, totalAvaliacoes: 0 }).temAvaliacao()).toBe(false)
  })
})

describe('Produto: frase dos índices', () => {
  test('devolve "Índice 91V: até 615 kg por pneu e 240 km/h"', () => {
    expect(umProduto().fraseDosIndices()).toBe('Índice 91V: até 615 kg por pneu e 240 km/h')
  })

  test.each([
    ['sem índice de carga', { indiceCarga: undefined }],
    ['sem índice de velocidade', { indiceVelocidade: undefined }],
  ])('%s, devolve nada', (_motivo, sobrescritas) => {
    expect(umProduto(sobrescritas).fraseDosIndices()).toBeUndefined()
  })
})

describe('IndiceCarga e IndiceVelocidade', () => {
  test.each([0, -1])('IndiceCarga recusa kg %d', (kg) => {
    const resultado = IndiceCarga.de({ codigo: '91', kg })

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('IndiceInvalido')
  })

  test.each([0, -1])('IndiceVelocidade recusa kmh %d', (kmh) => {
    const resultado = IndiceVelocidade.de({ codigo: 'V', kmh })

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('IndiceInvalido')
  })

  test('aceitam valores positivos', () => {
    const carga = IndiceCarga.de({ codigo: '91', kg: 615 })
    const velocidade = IndiceVelocidade.de({ codigo: 'V', kmh: 240 })

    expect(carga.ok && carga.valor.kg).toBe(615)
    expect(velocidade.ok && velocidade.valor.kmh).toBe(240)
  })
})

describe('Produto: veículos compatíveis', () => {
  test('mostraBuscaDeVeiculos() é verdadeiro com 9 veículos e falso com 8', () => {
    const produto = umProduto()
    expect(produto.veiculos).toHaveLength(9)
    expect(produto.mostraBuscaDeVeiculos()).toBe(true)

    expect(umProduto({ veiculos: produto.veiculos.slice(0, 8) }).mostraBuscaDeVeiculos()).toBe(
      false,
    )
  })

  test('veiculosCom("golf") devolve só as linhas do Golf, sem diferenciar maiúsculas', () => {
    const produto = umProduto()

    expect(produto.veiculosCom('golf').map((v) => v.modelo)).toEqual(['Golf', 'Golf'])
    expect(produto.veiculosCom('GOLF')).toHaveLength(2)
  })

  test('termo vazio (ou só espaços) devolve todas', () => {
    const produto = umProduto()

    expect(produto.veiculosCom('')).toHaveLength(9)
    expect(produto.veiculosCom('   ')).toHaveLength(9)
  })
})

describe('Produto: resumo e fábrica', () => {
  test('resumo() devolve o ProdutoResumo do mesmo produto', () => {
    const produto = umProduto()

    expect(produto.resumo()).toEqual({
      id: '3084',
      slug: produto.slug,
      nome: produto.nome,
      imagem: produto.imagem,
      disponibilidade: 'em_estoque',
      promocao: true,
      tem360: false,
      preco: produto.preco,
      nota: 4.9,
      totalAvaliacoes: 31,
      frete: produto.frete,
    })
  })

  test('a fábrica umProduto() cria um válido e aceita sobrescritas', () => {
    expect(umProduto()).toBeInstanceOf(Produto)
    expect(umProduto({ nome: 'Outro pneu' }).nome).toBe('Outro pneu')
  })

  test('é imutável', () => {
    const produto = umProduto()

    expect(Object.isFrozen(produto)).toBe(true)
  })

  test('paraDados() e Produto.de() fazem a volta sem perda', () => {
    const produto = umProdutoComGiro()

    expect(Produto.de(produto.paraDados())).toEqual(produto)
  })
})
