import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { umArtigoResumo, umaPaginaDeArtigos, umAutor } from '../../domain/__fabricas__/blog'
import CardArtigo from './CardArtigo.vue'
import CardAutor from './CardAutor.vue'
import CategoriasDoBlog from './CategoriasDoBlog.vue'
import ListaDeArtigos from './ListaDeArtigos.vue'
import MaisLidos from './MaisLidos.vue'

// T-1615 · REQ-16-01, REQ-16-03, REQ-16-04
const hrefs = (wrapper: {
  findAll: (s: string) => Array<{ attributes: (n: string) => string | undefined }>
}) => wrapper.findAll('a').map((a) => a.attributes('href'))

describe('CardArtigo', () => {
  test('liga categoria, artigo e autor às rotas do blog e deixa a capa decorativa', async () => {
    const wrapper = await mountSuspended(CardArtigo, { props: { artigo: umArtigoResumo() } })

    expect(hrefs(wrapper)).toEqual([
      '/blog/categoria/pneus',
      '/blog/quando-trocar-o-pneu',
      '/blog/autor/tireshop',
    ])
    expect(wrapper.get('h3').text()).toBe('Quando trocar o pneu')
    expect(wrapper.get('img').attributes()).toMatchObject({ alt: '', loading: 'lazy' })
    expect(wrapper.get('time').attributes('datetime')).toBe('2026-03-10')
  })

  // T-2004: `destaque` virou `prioridade` (a capa da primeira dobra); o que se garante é o mesmo.
  test('com prioridade, o título é o pedido e a capa não é preguiçosa', async () => {
    const wrapper = await mountSuspended(CardArtigo, {
      props: { artigo: umArtigoResumo(), prioridade: true, nivelTitulo: 'h2' },
    })

    expect(wrapper.find('h2').exists()).toBe(true)
    expect(wrapper.get('img').attributes('loading')).toBeUndefined()
    expect(wrapper.get('img').attributes('fetchpriority')).toBe('high')
  })

  // T-2004 · REQ-20-04, REQ-20-05
  test('o selo da categoria abre o texto, e o rodapé tem autor e data', async () => {
    const wrapper = await mountSuspended(CardArtigo, { props: { artigo: umArtigoResumo() } })

    const texto = wrapper.get('.ts-blog-card__texto')
    expect(texto.element.firstElementChild!.classList).toContain('ts-blog-selo')
    expect(texto.get('.ts-blog-selo').text()).toBe('Pneus')
    expect(wrapper.get('.ts-blog-card__rodape').text()).toContain('TireShop')
    expect(wrapper.get('.ts-blog-card__resumo').text()).toContain('Os sinais')
  })

  test('sobreposta mantém o resumo fora e os três links; compacta fica sem resumo e sem autor', async () => {
    const sobreposta = await mountSuspended(CardArtigo, {
      props: { artigo: umArtigoResumo(), variante: 'sobreposta' },
    })
    const compacta = await mountSuspended(CardArtigo, {
      props: { artigo: umArtigoResumo(), variante: 'compacta' },
    })

    expect(sobreposta.classes()).toContain('ts-blog-card--sobreposta')
    expect(sobreposta.find('.ts-blog-card__resumo').exists()).toBe(false)
    expect(hrefs(sobreposta)).toHaveLength(3)
    expect(compacta.classes()).toContain('ts-blog-card--compacta')
    expect(compacta.find('.ts-blog-card__resumo').exists()).toBe(false)
    expect(hrefs(compacta)).toEqual(['/blog/categoria/pneus', '/blog/quando-trocar-o-pneu'])
    expect(compacta.get('time').attributes('datetime')).toBe('2026-03-10')
  })
})

describe('CardAutor', () => {
  test('na caixa do artigo, leva à página do autor', async () => {
    const wrapper = await mountSuspended(CardAutor, { props: { autor: umAutor() } })

    expect(hrefs(wrapper)).toEqual(['/blog/autor/tireshop', '/blog/autor/tireshop'])
    expect(wrapper.text()).toContain('Equipe técnica')
  })

  test.each([
    [1, '1 artigo publicado'],
    [8, '8 artigos publicados'],
  ])('no perfil, o nome é o H1 e conta %i', async (totalDeArtigos, texto) => {
    const wrapper = await mountSuspended(CardAutor, {
      props: {
        autor: umAutor({ totalDeArtigos, bio: null, credencial: null }),
        perfil: true,
        nivelTitulo: 'h1',
      },
    })

    expect(wrapper.get('h1').text()).toBe('TireShop')
    expect(wrapper.text()).toContain(texto)
    expect(wrapper.find('a').exists()).toBe(false)
  })
})

describe('temas e mais lidos', () => {
  test('o tema atual é marcado', async () => {
    const wrapper = await mountSuspended(CategoriasDoBlog, {
      props: { categorias: [{ slug: 'pneus', nome: 'Pneus' }], atual: 'pneus' },
    })

    expect(wrapper.get('a').attributes('aria-current')).toBe('page')
  })

  test('sem itens, nenhum dos dois blocos aparece', async () => {
    const temas = await mountSuspended(CategoriasDoBlog, { props: { categorias: [] } })
    const lidos = await mountSuspended(MaisLidos, { props: { artigos: [] } })

    expect(temas.find('nav').exists()).toBe(false)
    expect(lidos.find('section').exists()).toBe(false)
  })
})

describe('ListaDeArtigos', () => {
  const base = { href: (n: number) => `/blog?pagina=${n}`, erro: null }

  test('mostra a grade sem repetir o destaque', async () => {
    const lista = umaPaginaDeArtigos([umArtigoResumo(), umArtigoResumo({ slug: 'outro' })])

    const wrapper = await mountSuspended(ListaDeArtigos, {
      props: { ...base, estado: 'sucesso', lista, semOArtigo: 'quando-trocar-o-pneu' },
    })

    expect(wrapper.findAll('article')).toHaveLength(1)
  })

  test('vazio e erro têm texto próprio', async () => {
    const vazio = await mountSuspended(ListaDeArtigos, {
      props: { ...base, estado: 'vazio', lista: umaPaginaDeArtigos([]) },
    })
    const erro = await mountSuspended(ListaDeArtigos, {
      props: {
        ...base,
        estado: 'erro',
        lista: null,
        erro: { tipo: 'ErroDeRede', tentarDeNovo: true, mensagem: 'x' },
      },
    })

    expect(vazio.text()).toContain('Ainda não há artigos aqui')
    await erro.get('button').trigger('click')
    expect(erro.emitted('tentar')).toHaveLength(1)
  })

  test('carregando mostra o esqueleto', async () => {
    const wrapper = await mountSuspended(ListaDeArtigos, {
      props: { ...base, estado: 'carregando', lista: null },
    })

    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(true)
  })
})
