import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { HtmlSeguro } from '#layers/shared'
import { paraProduto } from './produto.mapper'
import { ProdutoSchema, type ProdutoDTO } from './produto.schema'

// T-0409 · REQ-04-02, REQ-04-03, REQ-04-05, REQ-04-06, REQ-04-13, REQ-04-14, REQ-04-20
// (docs/api/openapi.yaml, Produto): as três fixtures da página de produto validam e viram
// `Produto`; o DTO não sai de adapters/.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')

function fixture(nome: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', `${nome}.json`), 'utf8'))
}

function dto(nome: string, sobrescritas: Record<string, unknown> = {}): ProdutoDTO {
  const validado = ProdutoSchema.safeParse({ ...fixture(nome), ...sobrescritas })
  if (!validado.success) throw new Error(JSON.stringify(validado.error.issues))
  return validado.data
}

function produto(nome: string, sobrescritas: Record<string, unknown> = {}) {
  const resultado = paraProduto(dto(nome, sobrescritas))
  if (!resultado.ok) throw new Error(JSON.stringify(resultado.erro))
  return resultado.valor
}

describe('ProdutoSchema', () => {
  test.each(['produto-3084', 'produto-3016-com-360', 'produto-4360-sem-estoque'])(
    '%s.json valida no schema',
    (nome) => {
      expect(ProdutoSchema.safeParse(fixture(nome)).success).toBe(true)
    },
  )

  test.each([
    ['sem galeria', undefined],
    ['com a galeria vazia', []],
  ])('%s é recusado, com o caminho do campo', (_motivo, galeria) => {
    const resposta = fixture('produto-3084')
    if (galeria === undefined) delete resposta.galeria
    else resposta.galeria = galeria

    const resultado = ProdutoSchema.safeParse(resposta)

    expect(resultado.success).toBe(false)
    if (resultado.success) throw new Error('esperava falha')
    expect(resultado.error.issues[0]?.path).toEqual(['galeria'])
  })
})

describe('paraProduto', () => {
  test('produto-3084.json vira Produto com R$ 529,00, 4 formas de pagamento, 17 linhas de ficha, 9 veículos e 3 migalhas', () => {
    const resultado = produto('produto-3084')

    expect(resultado.preco?.parcelado.total.formatar().replace(/\s/g, ' ')).toBe('R$ 529,00')
    expect(resultado.formasPagamento).toHaveLength(4)
    expect(resultado.formasPagamento[1]).toMatchObject({
      rotulo: 'Até 4x no cartão',
      parcelas: 4,
      observacao: '3% de desconto',
    })
    expect(resultado.formasPagamento[1]?.valorParcela.centavos).toBe(12828)
    expect(resultado.ficha).toHaveLength(17)
    expect(resultado.ficha[0]).toEqual({ rotulo: 'Medida', valor: '225/45R17' })
    expect(resultado.veiculos).toHaveLength(9)
    expect(resultado.migalhas).toHaveLength(3)
    expect(resultado.ean).toBe('8808563325293')
    expect(resultado.marca).toEqual({ slug: 'hankook', nome: 'Hankook' })
    expect(resultado.fraseDosIndices()).toBe('Índice 91V: até 615 kg por pneu e 240 km/h')
    expect(resultado.temSeloOriginal()).toBe(true)
    expect(resultado.galeria[0]).toMatchObject({ largura: 640, altura: 569 })
    expect(resultado.inmetro).toMatchObject({ largura: 600, altura: 449 })
    expect(resultado.perguntas).toHaveLength(4)
    expect(resultado.podeComprar()).toBe(true)
  })

  test('produto-3016-com-360.json vira produto com Giro360 de 12 quadros (480×320)', () => {
    const resultado = produto('produto-3016-com-360')

    expect(resultado.abreNoGiro()).toBe(true)
    expect(resultado.giro360?.total).toBe(12)
    expect(resultado.giro360?.largura).toBe(480)
    expect(resultado.giro360?.altura).toBe(320)
    expect(resultado.giro360?.quadroAtual).toBe('/img/produtos/360/3016/01.webp')
  })

  test('produto-4360-sem-estoque.json (preco null, formasPagamento []) vira produto sem preço exibível, com previsão em 12/12/2026', () => {
    const resultado = produto('produto-4360-sem-estoque')

    expect(resultado.mostraPreco()).toBe(false)
    expect(resultado.podeComprar()).toBe(false)
    expect(resultado.preco).toBeUndefined()
    expect(resultado.formasPagamento).toEqual([])
    expect(resultado.previsaoChegada).toBe('2026-12-12')
  })

  // T-0802 · REQ-08-07: run flat e desenho, para as linhas do Comparar.
  test('runFlat e desenho chegam ao Produto; desenho nulo ou vazio vira ausência', () => {
    expect(produto('produto-3084')).toMatchObject({ runFlat: false, desenho: 'Assimétrico' })
    expect(produto('produto-3084', { runFlat: true }).runFlat).toBe(true)
    expect(produto('produto-3084', { desenho: null }).desenho).toBeUndefined()
    expect(produto('produto-3084', { desenho: '' }).desenho).toBeUndefined()
  })

  test('originalDe, giro360, inmetro, indiceCarga e previsaoChegada nulos viram ausência, sem erro', () => {
    const resultado = produto('produto-3084', {
      originalDe: null,
      giro360: null,
      inmetro: null,
      indiceCarga: null,
      previsaoChegada: null,
      ean: null,
      garantia: null,
    })

    expect(resultado.originalDe).toBeUndefined()
    expect(resultado.giro360).toBeUndefined()
    expect(resultado.inmetro).toBeUndefined()
    expect(resultado.indiceCarga).toBeUndefined()
    expect(resultado.previsaoChegada).toBeUndefined()
    expect(resultado.ean).toBeUndefined()
    expect(resultado.garantia).toBeUndefined()
    expect(resultado.fraseDosIndices()).toBeUndefined()
  })

  test('giro com menos de 12 quadros vira ausência (a página mostra a foto)', () => {
    const resultado = produto('produto-3084', {
      giro360: { quadros: ['/a.webp', '/b.webp'], largura: 480, altura: 320 },
    })

    expect(resultado.abreNoGiro()).toBe(false)
  })

  test('descricaoHtml e respostaHtml viram HtmlSeguro (a descrição aceita as tabelas)', () => {
    const resultado = produto('produto-3084')

    expect(resultado.descricao).toBeInstanceOf(HtmlSeguro)
    expect(resultado.descricao.html).toContain('<table>')
    expect(resultado.perguntas[0]?.resposta).toBeInstanceOf(HtmlSeguro)
  })

  test('<script> na descrição é recusado, como ErroDeContrato com o caminho', () => {
    const resultado = paraProduto(
      dto('produto-3084', { descricaoHtml: '<p>oi</p><script>alert(1)</script>' }),
    )

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro).toMatchObject({ tipo: 'ErroDeContrato', caminho: 'descricaoHtml' })
  })

  test('resposta da FAQ fora da lista branca também é recusada', () => {
    const resultado = paraProduto(
      dto('produto-3084', { faq: [{ pergunta: 'x', respostaHtml: '<img src="x">' }] }),
    )

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro).toMatchObject({ tipo: 'ErroDeContrato', caminho: 'faq.0.respostaHtml' })
  })

  test('migalha com href null vira item sem link', () => {
    const resultado = produto('produto-3016-com-360')

    expect(resultado.migalhas[0]).toEqual({ rotulo: 'Pneus para pick-ups e SUVs', href: null })
  })

  test.each([
    ['indiceCarga', { indiceCarga: { codigo: '91', kg: 0 } }],
    ['indiceVelocidade', { indiceVelocidade: { codigo: 'V', kmh: 0 } }],
    ['galeria.0', { galeria: [{ src: '/a.webp', largura: 0, altura: 569, alt: 'x' }] }],
    ['inmetro', { inmetro: { src: '/a.webp', largura: 600, altura: 0, alt: 'x' } }],
  ])('valor impossível em %s vira ErroDeContrato com o caminho', (caminho, sobrescritas) => {
    const resultado = paraProduto(dto('produto-3084', sobrescritas))

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro).toMatchObject({ tipo: 'ErroDeContrato', caminho })
  })
})
