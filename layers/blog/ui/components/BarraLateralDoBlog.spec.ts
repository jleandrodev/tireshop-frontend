import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { umArtigoResumo } from '../../domain/__fabricas__/blog'
import BarraLateralDoBlog from './BarraLateralDoBlog.vue'
import BuscaNoBlog from './BuscaNoBlog.vue'
import CategoriasDoBlog from './CategoriasDoBlog.vue'

// T-2005 · REQ-20-02, REQ-20-03, REQ-20-06
const categorias = [
  { slug: 'dicas', nome: 'Dicas', total: 1 },
  { slug: 'pneus', nome: 'Pneus', total: 10 },
]

describe('BuscaNoBlog', () => {
  test('é um formulário GET para a home do blog, com o campo `busca`', async () => {
    const wrapper = await mountSuspended(BuscaNoBlog, { props: { termo: 'calibragem' } })

    const form = wrapper.get('form')
    expect(form.attributes()).toMatchObject({ method: 'get', action: '/blog' })
    const campo = wrapper.get('input[name="busca"]')
    expect(campo.attributes('type')).toBe('search')
    expect((campo.element as HTMLInputElement).value).toBe('calibragem')
    expect(wrapper.get(`label[for="${campo.attributes('id')}"]`).text()).toBe('Termo da busca')
    expect(wrapper.get('button[type="submit"]').text()).toBe('Buscar')
  })
})

describe('CategoriasDoBlog', () => {
  test('mostra a contagem quando vem e marca a atual', async () => {
    const wrapper = await mountSuspended(CategoriasDoBlog, {
      props: { categorias, atual: 'pneus' },
    })

    const links = wrapper.findAll('a')
    expect(links.map((a) => a.attributes('href'))).toEqual([
      '/blog/categoria/dicas',
      '/blog/categoria/pneus',
    ])
    expect(links[0]!.text()).toBe('Dicas, 1 artigo')
    expect(links[1]!.text()).toBe('Pneus, 10 artigos')
    expect(links[1]!.attributes('aria-current')).toBe('page')
    expect(links[0]!.attributes('aria-current')).toBeUndefined()
  })

  test('sem `total`, não há contagem', async () => {
    const wrapper = await mountSuspended(CategoriasDoBlog, {
      props: { categorias: [{ slug: 'pneus', nome: 'Pneus' }] },
    })

    expect(wrapper.find('.ts-blog-contagem').exists()).toBe(false)
    expect(wrapper.get('a').text()).toBe('Pneus')
  })
})

describe('BarraLateralDoBlog', () => {
  test('monta busca, chamada, categorias, artigos e autores, nessa ordem', async () => {
    const wrapper = await mountSuspended(BarraLateralDoBlog, {
      props: {
        termo: 'aro',
        categorias,
        artigos: [umArtigoResumo()],
        autores: [{ slug: 'tireshop', nome: 'TireShop', tipo: 'organizacao', foto: null }],
      },
    })

    expect(wrapper.get('aside').attributes('aria-label')).toBe('Mais do blog')
    expect(wrapper.findAll('h2').map((h) => h.text())).toEqual([
      'Buscar no blog',
      'Categorias',
      'Mais lidos',
      'Quem escreve',
    ])
    expect(wrapper.find('.ts-blog-chamada').exists()).toBe(true)
    expect(wrapper.find('.ts-blog-lidos .ts-blog-card--compacta').exists()).toBe(true)
    expect(wrapper.get('a[href="/blog/autores"]').text()).toBe('Conheça quem escreve')
  })

  test('sem dados, ficam só a busca e a chamada', async () => {
    const wrapper = await mountSuspended(BarraLateralDoBlog, { props: {} })

    expect(wrapper.findAll('h2').map((h) => h.text())).toEqual(['Buscar no blog'])
    expect(wrapper.find('nav').exists()).toBe(false)
    expect(wrapper.find('.ts-blog-chamada').exists()).toBe(true)
  })

  test('fixa: a chamada e os relacionados ficam no bloco que acompanha a rolagem', async () => {
    const wrapper = await mountSuspended(BarraLateralDoBlog, {
      props: {
        categorias,
        artigos: [umArtigoResumo()],
        tituloDosArtigos: 'Posts relacionados',
        fixa: true,
      },
    })

    const fixa = wrapper.get('[data-lateral-fixa]')
    expect(fixa.find('.ts-blog-chamada').exists()).toBe(true)
    expect(fixa.get('h2').text()).toBe('Posts relacionados')
    expect(wrapper.findAll('.ts-blog-chamada')).toHaveLength(1)
    expect(fixa.find('nav').exists()).toBe(false)
  })
})
