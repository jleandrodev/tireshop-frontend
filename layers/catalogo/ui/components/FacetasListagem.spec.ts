import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { CriterioDeListagem } from '../../domain/criterio-de-listagem'
import type { Faceta } from '../../domain/faceta'
import FacetasListagem from './FacetasListagem.vue'

// T-0314 · REQ-03-05, REQ-03-06, REQ-03-08: a lateral (T-0316) e o painel do celular (T-0317)
// renderizam o mesmo componente — classes `ts-filtros*` do protótipo
// (portal/alta-fidelidade/css/catalogo.css), ainda não portadas para o projeto (entram com a
// task que monta a página, que importa a folha). `facetasExibiveis`/`marcada` (T-0305) é quem
// decide o que mostrar; o componente só chama e renderiza.

const FACETAS: readonly Faceta[] = [
  {
    chave: 'aro',
    rotulo: 'Aro',
    opcoes: [
      { valor: '17', rotulo: 'Aro 17', total: 24 },
      { valor: '20', rotulo: 'Aro 20', total: 1 },
      { valor: '22', rotulo: 'Aro 22', total: 0 },
    ],
  },
  {
    chave: 'marca',
    rotulo: 'Marca',
    opcoes: [{ valor: 'hankook', rotulo: 'Hankook', total: 3 }],
  },
]

describe('FacetasListagem', () => {
  test('um fieldset com legend por faceta exibível, na ordem recebida', async () => {
    const criterio = CriterioDeListagem.inicial('pneus-para-carros')
    const wrapper = await mountSuspended(FacetasListagem, { props: { facetas: FACETAS, criterio } })

    const legends = wrapper.findAll('fieldset legend')
    expect(legends.map((legend) => legend.text())).toEqual(['Aro'])
  })

  test('faceta com uma opção só não é renderizada (Marca, com só Hankook)', async () => {
    const criterio = CriterioDeListagem.inicial('pneus-para-carros')
    const wrapper = await mountSuspended(FacetasListagem, { props: { facetas: FACETAS, criterio } })

    expect(wrapper.text()).not.toContain('Hankook')
  })

  test('cada opção exibível mostra rótulo e contagem; a opção com total 0 não aparece', async () => {
    const criterio = CriterioDeListagem.inicial('pneus-para-carros')
    const wrapper = await mountSuspended(FacetasListagem, { props: { facetas: FACETAS, criterio } })

    const opcoes = wrapper.findAll('.ts-filtros__opcao')
    expect(opcoes).toHaveLength(2)
    expect(opcoes[0]!.text()).toContain('Aro 17')
    expect(opcoes[0]!.text()).toContain('24')
    expect(opcoes[1]!.text()).toContain('Aro 20')
    expect(wrapper.text()).not.toContain('Aro 22')
  })

  test('a opção marcada no critério vem com o checkbox checked', async () => {
    const criterio = CriterioDeListagem.inicial('pneus-para-carros').alternar('aro', '17')
    const wrapper = await mountSuspended(FacetasListagem, { props: { facetas: FACETAS, criterio } })

    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    const aro17 = checkboxes.find((input) => (input.element as HTMLInputElement).value === '17')!
    const aro20 = checkboxes.find((input) => (input.element as HTMLInputElement).value === '20')!
    expect((aro17.element as HTMLInputElement).checked).toBe(true)
    expect((aro20.element as HTMLInputElement).checked).toBe(false)
  })

  test('marcar uma opção emite alternar com a chave e o valor', async () => {
    const criterio = CriterioDeListagem.inicial('pneus-para-carros')
    const wrapper = await mountSuspended(FacetasListagem, { props: { facetas: FACETAS, criterio } })

    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    const aro17 = checkboxes.find((input) => (input.element as HTMLInputElement).value === '17')!
    await aro17.trigger('change')

    expect(wrapper.emitted('alternar')).toEqual([['aro', '17']])
  })

  test('"Limpar" só aparece com filtro ativo e emite limpar', async () => {
    const semFiltro = CriterioDeListagem.inicial('pneus-para-carros')
    const wrapperSemFiltro = await mountSuspended(FacetasListagem, {
      props: { facetas: FACETAS, criterio: semFiltro },
    })
    expect(wrapperSemFiltro.find('.ts-filtros__limpar').exists()).toBe(false)

    const comFiltro = semFiltro.alternar('aro', '17')
    const wrapperComFiltro = await mountSuspended(FacetasListagem, {
      props: { facetas: FACETAS, criterio: comFiltro },
    })
    const limpar = wrapperComFiltro.find('.ts-filtros__limpar')
    expect(limpar.exists()).toBe(true)

    await limpar.trigger('click')
    expect(wrapperComFiltro.emitted('limpar')).toEqual([[]])
  })

  test('cada label de opção tem a classe que garante o alvo de toque de 44px (conferido no e2e, com o CSS carregado)', async () => {
    const criterio = CriterioDeListagem.inicial('pneus-para-carros')
    const wrapper = await mountSuspended(FacetasListagem, { props: { facetas: FACETAS, criterio } })

    for (const label of wrapper.findAll('label')) {
      expect(label.classes()).toContain('ts-filtros__opcao')
    }
  })

  test('com prefixo, os ids do checkbox e do label ficam únicos (lateral x painel do celular)', async () => {
    const criterio = CriterioDeListagem.inicial('pneus-para-carros')
    const semPrefixo = await mountSuspended(FacetasListagem, {
      props: { facetas: FACETAS, criterio },
    })
    const comPrefixo = await mountSuspended(FacetasListagem, {
      props: { facetas: FACETAS, criterio, prefixo: 'painel-' },
    })

    const idSemPrefixo = semPrefixo.find('input[type="checkbox"]').attributes('id')!
    const idComPrefixo = comPrefixo.find('input[type="checkbox"]').attributes('id')!
    expect(idComPrefixo).not.toBe(idSemPrefixo)
    expect(idComPrefixo.startsWith('painel-')).toBe(true)

    const label = comPrefixo.find('label')
    expect(label.attributes('for')).toBe(idComPrefixo)
  })
})
