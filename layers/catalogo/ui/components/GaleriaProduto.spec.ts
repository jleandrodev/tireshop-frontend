import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { umProduto, umProdutoComGiro } from '../../domain/__fabricas__/produto'
import GaleriaProduto from './GaleriaProduto.vue'

// T-0417 · REQ-04-02, REQ-04-03 (RT45): foto, miniaturas e selos; com giro, abre nele.

function texto(valor: string | undefined): string {
  return (valor ?? '').replace(/\s+/g, ' ').trim()
}

describe('GaleriaProduto', () => {
  test('sem giro: foto 640×569 visível, uma miniatura com aria-pressed="true" e a legenda do fabricante', async () => {
    const wrapper = await mountSuspended(GaleriaProduto, { props: { produto: umProduto() } })

    const foto = wrapper.get('img.ts-galeria__foto')
    expect(foto.attributes('width')).toBe('640')
    expect(foto.attributes('height')).toBe('569')
    expect(foto.classes()).not.toContain('ts-galeria__foto--oculta')
    const miniaturas = wrapper.findAll('.ts-galeria__mini')
    expect(miniaturas).toHaveLength(1)
    expect(miniaturas[0]?.attributes('aria-pressed')).toBe('true')
    expect(wrapper.find('.ts-galeria__360').exists()).toBe(false)
    expect(wrapper.get('.ts-galeria__legenda').text()).toBe('Imagem ilustrativa do fabricante.')
  })

  test('com giro: a miniatura "360°" vem ativa, a foto fica oculta e a legenda fala do 360°', async () => {
    const wrapper = await mountSuspended(GaleriaProduto, {
      props: { produto: umProdutoComGiro() },
    })

    const [giro, foto] = wrapper.findAll('.ts-galeria__mini')
    expect(giro?.text()).toContain('360°')
    expect(giro?.attributes('aria-pressed')).toBe('true')
    expect(foto?.attributes('aria-pressed')).toBe('false')
    expect(wrapper.get('img.ts-galeria__foto').classes()).toContain('ts-galeria__foto--oculta')
    expect(wrapper.get('.ts-galeria__360').classes()).not.toContain('ts-galeria__360--oculta')
    expect(wrapper.get('.ts-galeria__legenda').text()).toBe('Fotos reais do produto, em 360°.')
  })

  test('tocar na miniatura da foto mostra a foto e inverte os aria-pressed', async () => {
    const wrapper = await mountSuspended(GaleriaProduto, {
      props: { produto: umProdutoComGiro() },
    })

    await wrapper.findAll('.ts-galeria__mini')[1]!.trigger('click')

    const [giro, foto] = wrapper.findAll('.ts-galeria__mini')
    expect(giro?.attributes('aria-pressed')).toBe('false')
    expect(foto?.attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('img.ts-galeria__foto').classes()).not.toContain('ts-galeria__foto--oculta')
    expect(wrapper.get('.ts-galeria__360').classes()).toContain('ts-galeria__360--oculta')

    await giro!.trigger('click')
    expect(wrapper.findAll('.ts-galeria__mini')[0]?.attributes('aria-pressed')).toBe('true')
  })

  test('selo "Promoção" só em promoção', async () => {
    const emPromocao = await mountSuspended(GaleriaProduto, { props: { produto: umProduto() } })
    const semPromocao = await mountSuspended(GaleriaProduto, {
      props: { produto: umProduto({ promocao: false }) },
    })

    expect(emPromocao.find('.ts-selo--promo').text()).toBe('Promoção')
    expect(semPromocao.find('.ts-selo--promo').exists()).toBe(false)
  })

  test('selo de frete com o texto alternativo "Frete grátis Sul e Sudeste acima de R$ 1.000,00"', async () => {
    const wrapper = await mountSuspended(GaleriaProduto, { props: { produto: umProduto() } })

    const selo = wrapper.get('img.ts-selo-frete')
    expect(texto(selo.attributes('alt'))).toBe('Frete grátis Sul e Sudeste acima de R$ 1.000,00')
    expect(selo.attributes('src')).toBe('/img/selos/frete-sul-sudeste.gif')
  })

  test('sem selo de frete nem promoção, não há caixa de selos', async () => {
    const wrapper = await mountSuspended(GaleriaProduto, {
      props: { produto: umProduto({ promocao: false, frete: undefined }) },
    })

    expect(wrapper.find('.ts-galeria__selos').exists()).toBe(false)
  })

  test('a lista de miniaturas tem o rótulo "Imagens do produto"', async () => {
    const wrapper = await mountSuspended(GaleriaProduto, { props: { produto: umProduto() } })

    expect(wrapper.get('ul.ts-galeria__miniaturas').attributes('aria-label')).toBe(
      'Imagens do produto',
    )
  })

  test('a foto principal tem width, height, alt com o nome do pneu e não tem loading="lazy"', async () => {
    const produto = umProduto()
    const wrapper = await mountSuspended(GaleriaProduto, { props: { produto } })

    const foto = wrapper.get('img.ts-galeria__foto')
    expect(foto.attributes('alt')).toBe(produto.nome)
    expect(foto.attributes('loading')).toBeUndefined()
  })
})
