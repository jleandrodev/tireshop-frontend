import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { Dinheiro, rotas } from '#layers/shared'
import { umProdutoResumo } from '../../domain/__fabricas__/produto'
import { Preco } from '../../domain/preco'
import { seloFrete } from '../../domain/produto-resumo'
import CardProduto from './CardProduto.vue'

// T-0313 · REQ-03-03, REQ-03-04 (docs/domain/catalogo.md): o card usa as classes `ts-card*` do
// protótipo — nenhuma classe nova. `ProdutoResumo` (T-0303) ganhou `id`, `slug`, `nome`,
// `imagem`, `promocao`, `tem360` e `totalAvaliacoes` — campos aditivos que só este card usa.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

function umDinheiro(centavos: number): Dinheiro {
  const resultado = Dinheiro.deCentavos(centavos)
  if (!resultado.ok) throw new Error('dinheiro de prova inválido')
  return resultado.valor
}

function umPreco(sobrescritas: { de?: number } = {}): Preco {
  const resultado = Preco.de({
    parcelado: {
      total: umDinheiro(52900),
      parcelas: 12,
      valorParcela: umDinheiro(4408),
    },
    aVista: { valor: umDinheiro(50255), descontoPercentual: 12 },
    de: sobrescritas.de ? umDinheiro(sobrescritas.de) : undefined,
  })
  if (!resultado.ok) throw new Error('preço de prova inválido')
  return resultado.valor
}

async function montar(sobrescritas: Parameters<typeof umProdutoResumo>[0] = {}) {
  const produto = umProdutoResumo(sobrescritas)
  const wrapper = await mountSuspended(CardProduto, { props: { produto } })
  return { wrapper, produto }
}

describe('CardProduto', () => {
  test('o nome fica num h2, com link para a rota do produto', async () => {
    const { wrapper, produto } = await montar()

    const h2 = wrapper.find('h2')
    expect(h2.text()).toBe(produto.nome)
    const link = h2.find('a')
    expect(link.attributes('href')).toBe(rotas.produto(produto))
  })

  test('o selo "Promoção" só aparece em promoção', async () => {
    const { wrapper: comPromo } = await montar({ promocao: true })
    expect(comPromo.find('.ts-selo--promo').exists()).toBe(true)

    const { wrapper: semPromo } = await montar({ promocao: false })
    expect(semPromo.find('.ts-selo--promo').exists()).toBe(false)
  })

  test('o selo "360°" só aparece com giro', async () => {
    const { wrapper: com360 } = await montar({ tem360: true })
    expect(com360.find('.ts-selo--360').text()).toBe('360°')

    const { wrapper: sem360 } = await montar({ tem360: false })
    expect(sem360.find('.ts-selo--360').exists()).toBe(false)
  })

  test('o selo de frete tem o texto da regra como alternativo', async () => {
    const { wrapper, produto } = await montar()

    const selo = wrapper.find('.ts-selo-frete')
    expect(selo.attributes('alt')).toBe(seloFrete(produto))
  })

  // T-0913 · REQ-09-18: o selo fica abaixo da primeira dobra na Home (ofertas) — preguiçoso, como
  // a foto do card e como no protótipo (`partials/card.html.j2`).
  test('o selo de frete tem loading="lazy"', async () => {
    const { wrapper } = await montar()

    expect(wrapper.find('.ts-selo-frete').attributes('loading')).toBe('lazy')
  })

  test('sem frete, não há selo', async () => {
    const { wrapper } = await montar({ frete: undefined })

    expect(wrapper.find('.ts-selo-frete').exists()).toBe(false)
  })

  test('mostra o preço parcelado, a parcela e o à vista', async () => {
    const { wrapper } = await montar({ preco: umPreco() })

    expect(texto(wrapper.find('.ts-preco__valor').text())).toBe('R$ 529,00')
    expect(texto(wrapper.find('.ts-preco__rotulo').text())).toBe('em até 12x de R$ 44,08 sem juros')
    expect(texto(wrapper.find('.ts-preco__vista > span').text())).toBe('R$ 502,55 à vista')
  })

  test('preço anterior riscado, com texto para leitor de tela, só quando há', async () => {
    const { wrapper: comDe } = await montar({ preco: umPreco({ de: 59900 }) })
    const anterior = comDe.find('.ts-preco__de')
    expect(texto(anterior.text())).toContain('R$ 599,00')
    expect(anterior.find('.ts-sr-only').exists()).toBe(true)

    const { wrapper: semDe } = await montar({ preco: umPreco() })
    expect(semDe.find('.ts-preco__de').exists()).toBe(false)
  })

  test('estrelas com aria-label "Nota 4,9 de 5, em 31 avaliações"', async () => {
    const { wrapper } = await montar({ nota: 4.9, totalAvaliacoes: 31 })

    const estrelas = wrapper.find('.ts-estrelas')
    expect(estrelas.attributes('aria-label')).toBe('Nota 4,9 de 5, em 31 avaliações')
  })

  test('sem avaliação, não há estrelas', async () => {
    const { wrapper } = await montar({ nota: undefined })

    expect(wrapper.find('.ts-estrelas').exists()).toBe(false)
  })

  test('o botão "Comprar" emite comprar com o id e tem aria-label com o nome', async () => {
    const { wrapper, produto } = await montar({ disponibilidade: 'em_estoque' })

    const botao = wrapper.find('button')
    expect(botao.text()).toBe('Comprar')
    expect(botao.attributes('aria-label')).toBe(`Comprar ${produto.nome}`)

    await botao.trigger('click')

    expect(wrapper.emitted('comprar')).toEqual([[produto.id]])
  })

  test('sem estoque: sem preço e sem "Comprar"; mostra "Avise-me" com link para o produto', async () => {
    const { wrapper, produto } = await montar({ disponibilidade: 'sem_estoque' })

    expect(wrapper.find('.ts-preco').exists()).toBe(false)
    expect(wrapper.find('button').exists()).toBe(false)

    const link = wrapper.find('a.ts-btn')
    expect(link.text()).toBe('Avise-me')
    expect(link.attributes('href')).toBe(rotas.produto(produto))
  })

  test('a imagem tem width, height, alt e loading="lazy"', async () => {
    const { wrapper, produto } = await montar()

    const img = wrapper.find('.ts-card__foto')
    expect(img.attributes('width')).toBe(String(produto.imagem.largura))
    expect(img.attributes('height')).toBe(String(produto.imagem.altura))
    expect(img.attributes('alt')).toBe(produto.imagem.alt)
    expect(img.attributes('loading')).toBe('lazy')
  })
})

// T-1433 · REQ-14-03: o card volta a ser o do protótipo (`card.html.j2`).
describe('CardProduto, como no protótipo', () => {
  test('o Comprar é filho direto do corpo, em largura total', async () => {
    const { wrapper } = await montar()

    const botao = wrapper.get('.ts-card__corpo > button.ts-card__acao')
    expect(botao.classes()).toEqual(expect.arrayContaining(['ts-btn--acao', 'ts-btn--block']))
  })

  test('o selo de frete grátis fica na mídia, depois da foto', async () => {
    const { wrapper } = await montar()

    const midia = wrapper.get('.ts-card__midia')
    expect(midia.find('.ts-card__foto ~ img.ts-selo-frete').exists()).toBe(true)
    expect(wrapper.find('.ts-card__corpo .ts-selo-frete').exists()).toBe(false)
  })

  test('mostra a nota em número, com o total, e só estrelas preenchidas (as vazias em cinza)', async () => {
    const { wrapper } = await montar({ nota: 3.8, totalAvaliacoes: 12 })

    expect(texto(wrapper.get('.ts-card__avaliacao .ts-num').text())).toBe('3,8 (12)')
    const usos = wrapper.findAll('.ts-estrelas use')
    expect(usos.every((uso) => uso.attributes('href') === '#i-star-cheia')).toBe(true)
    expect(wrapper.findAll('.ts-estrela--vazia')).toHaveLength(1)
  })

  test('o à vista diz o desconto, a parcela vem em negrito e o "Preço anterior:" antes do valor', async () => {
    const { wrapper } = await montar({ preco: umPreco({ de: 62000 }) })

    expect(texto(wrapper.get('.ts-preco__vista .ts-preco__rotulo').text())).toBe(
      '12% de desconto no Pix, boleto ou 1x no cartão',
    )
    expect(texto(wrapper.get('.ts-preco__prazo strong').text())).toBe('12x de R$ 44,08')
    expect(texto(wrapper.get('.ts-preco__de').text())).toBe('Preço anterior: R$ 620,00')
  })
})
