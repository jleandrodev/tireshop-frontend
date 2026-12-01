import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { osArtigosDaHome } from '../../domain/__fabricas__/pagina-inicial'
import BlogDaHome from './BlogDaHome.vue'

// T-0912 · REQ-09-12: "Guia do Pneu" com os 3 artigos de `home.json`.

const BLOG = 'https://www.tireshop.com.br/Blog/'

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

function montar(artigos = osArtigosDaHome()) {
  return mountSuspended(BlogDaHome, { props: { artigos, hrefTodos: BLOG } })
}

describe('BlogDaHome', () => {
  test('há o H2 "Guia do Pneu" e 3 artigos, cada um em um article', async () => {
    const wrapper = await montar()

    expect(wrapper.get('h2').text()).toBe('Guia do Pneu')
    expect(wrapper.findAll('ul.ts-blog > li > article.ts-artigo')).toHaveLength(3)
  })

  test('o título fica em H3, com link para a URL externa do artigo', async () => {
    const wrapper = await montar()

    const link = wrapper.findAll('.ts-artigo')[0]!.get('h3 a')
    expect(link.text()).toBe('Pneu ressecado: causas, riscos e como identificar')
    expect(link.attributes('href')).toBe('https://www.tireshop.com.br/Blog/pneu-ressecado')
  })

  test('mostra "Pneus · 08/09/2026" e o resumo', async () => {
    const artigo = (await montar()).findAll('.ts-artigo')[0]!

    expect(texto(artigo.get('.ts-artigo__cat').text())).toBe('Pneus · 08/09/2026')
    expect(artigo.findAll('p').at(-1)!.text()).toBe(
      'Como reconhecer o ressecamento, por que ele é perigoso e o que fazer quando aparece.',
    )
  })

  test('a arte tem alt vazio, width, height e loading="lazy"', async () => {
    const img = (await montar()).get('.ts-artigo__img')

    expect(img.attributes()).toMatchObject({
      alt: '',
      width: '640',
      height: '385',
      loading: 'lazy',
      src: '/img/blog/pneu-ressecado-640.webp',
    })
  })

  test('as setas "Artigo anterior" e "Próximo artigo" existem para o carrossel do celular', async () => {
    const wrapper = await montar()

    const controles = wrapper.get('.ts-blog__controles')
    expect(controles.find('button[aria-label="Artigo anterior"]').exists()).toBe(true)
    expect(controles.find('button[aria-label="Próximo artigo"]').exists()).toBe(true)
  })

  test('o link "Ver todos os artigos" recebe o destino por props', async () => {
    const link = (await montar()).get('.ts-secao__cabeca a.ts-link')

    expect(link.text()).toBe('Ver todos os artigos')
    expect(link.attributes('href')).toBe(BLOG)
  })

  test('sem artigos, a seção não é renderizada', async () => {
    expect((await montar([])).find('section').exists()).toBe(false)
  })
})
