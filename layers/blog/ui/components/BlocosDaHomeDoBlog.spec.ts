import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { umArtigoResumo } from '../../domain/__fabricas__/blog'
import AberturaDoDestaque from './AberturaDoDestaque.vue'
import CategoriasEmIcones from './CategoriasEmIcones.vue'
import DestaquesDoBlog from './DestaquesDoBlog.vue'
import SecaoDeCategoria from './SecaoDeCategoria.vue'

// T-2006 · REQ-20-04, REQ-20-08
const artigos = (n: number) =>
  Array.from({ length: n }, (_, i) =>
    umArtigoResumo({ slug: `artigo-${i + 1}`, titulo: `Artigo ${i + 1}` }),
  )

describe('AberturaDoDestaque', () => {
  test('tem categoria, título, resumo, autor, data e "Ler artigo", sem disputar o H1', async () => {
    const wrapper = await mountSuspended(AberturaDoDestaque, {
      props: { artigo: umArtigoResumo() },
    })

    expect(wrapper.get('section').attributes('aria-label')).toBe('Artigo em destaque')
    expect(wrapper.findAll('article')).toHaveLength(1)
    expect(wrapper.find('h1, h2, h3').exists()).toBe(false)
    expect(wrapper.get('.ts-blog-selo').text()).toBe('Pneus')
    expect(wrapper.text()).toContain('Os sinais que o pneu dá')
    expect(wrapper.get('time').attributes('datetime')).toBe('2026-03-10')
    const ler = wrapper.get('.ts-blog-abertura__botao')
    expect(ler.attributes('href')).toBe('/blog/quando-trocar-o-pneu')
    expect(ler.text()).toContain('Ler artigo')
    const capa = wrapper.get('img')
    expect(capa.attributes('fetchpriority')).toBe('high')
    expect(capa.attributes('loading')).toBeUndefined()
  })
})

describe('DestaquesDoBlog', () => {
  test('o primeiro é grande, sobre a capa, e até 4 vão na lista compacta', async () => {
    const wrapper = await mountSuspended(DestaquesDoBlog, { props: { artigos: artigos(6) } })

    expect(wrapper.findAll('.ts-blog-card--sobreposta')).toHaveLength(1)
    expect(wrapper.get('.ts-blog-card--sobreposta').text()).toContain('Artigo 1')
    expect(wrapper.findAll('.ts-blog-destaques__lista .ts-blog-card--compacta')).toHaveLength(4)
    expect(wrapper.get('h2').text()).toBe('Mais lidos')
  })

  test('sem artigos, o bloco não aparece', async () => {
    const wrapper = await mountSuspended(DestaquesDoBlog, { props: { artigos: [] } })

    expect(wrapper.find('section').exists()).toBe(false)
  })
})

describe('CategoriasEmIcones', () => {
  test('um link com ícone por categoria; a desconhecida usa o ícone padrão', async () => {
    const wrapper = await mountSuspended(CategoriasEmIcones, {
      props: {
        categorias: [
          { slug: 'pneus', nome: 'Pneus' },
          { slug: 'dicas', nome: 'Dicas' },
          { slug: 'nova', nome: 'Nova' },
        ],
      },
    })

    const links = wrapper.findAll('a')
    expect(links.map((a) => a.attributes('href'))).toEqual([
      '/blog/categoria/pneus',
      '/blog/categoria/dicas',
      '/blog/categoria/nova',
    ])
    expect(links.map((a) => a.text())).toEqual(['Pneus', 'Dicas', 'Nova'])
    expect(
      wrapper.findAll('.ts-blog-icones__circulo').map((c) => c.attributes('data-icone')),
    ).toEqual(['pneu', 'lampada', 'file-text'])
    expect(wrapper.find('use[href="#i-pneu"]').exists()).toBe(true)
  })
})

describe('SecaoDeCategoria', () => {
  test('mostra o nome, "Ver todos" e no máximo 3 artigos', async () => {
    const wrapper = await mountSuspended(SecaoDeCategoria, {
      props: { categoria: { slug: 'dicas', nome: 'Dicas' }, artigos: artigos(5) },
    })

    expect(wrapper.get('h2').text()).toBe('Dicas')
    expect(wrapper.get('.ts-blog-ver-todos').attributes('href')).toBe('/blog/categoria/dicas')
    expect(wrapper.get('.ts-blog-ver-todos').text()).toContain('Ver todos')
    expect(wrapper.findAll('article')).toHaveLength(3)
  })

  test('sem artigos, a seção não aparece', async () => {
    const wrapper = await mountSuspended(SecaoDeCategoria, {
      props: { categoria: { slug: 'dicas', nome: 'Dicas' }, artigos: [] },
    })

    expect(wrapper.find('section').exists()).toBe(false)
  })
})
