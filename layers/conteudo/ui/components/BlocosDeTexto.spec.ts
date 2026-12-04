import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, expectTypeOf, test } from 'vitest'
import type { HtmlSeguro } from '#layers/shared'
import type {
  BlocoAviso,
  BlocoDeTexto,
  BlocoLista,
  BlocoParagrafo,
  BlocoPassos,
} from '../../domain/bloco-de-texto'
import type { PerguntaFrequente } from '../../domain/pagina-inicial'
import {
  umaPolitica,
  umaPoliticaDePerguntasFrequentes,
  umBloco,
} from '../../domain/__fabricas__/politica'
import BlocosDeTexto from './BlocosDeTexto.vue'

// T-1009 · REQ-10-04, REQ-10-05, REQ-10-06: cada tipo de bloco vira o HTML do protótipo.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

function montar(blocos: readonly BlocoDeTexto[] = umaPolitica().blocos) {
  return mountSuspended(BlocosDeTexto, { props: { blocos, prefixoId: 'pol' } })
}

describe('BlocosDeTexto', () => {
  test('paragrafo vira p, com o strong de "número do Pedido" preservado', async () => {
    const wrapper = await montar()

    const primeiro = wrapper.get('.ts-politica__texto > p')
    expect(primeiro.findAll('strong').map((strong) => strong.text())).toContain('número do Pedido')
  })

  test('titulo de nível 2 vira h2; de nível 3, h3', async () => {
    const wrapper = await montar([
      umBloco.titulo(2, 'Procedimentos de troca e devolução'),
      umBloco.titulo(3, 'Detalhe'),
    ])

    expect(wrapper.get('h2').text()).toBe('Procedimentos de troca e devolução')
    expect(wrapper.get('h3').text()).toBe('Detalhe')
  })

  test('lista vira ul com um li por item', async () => {
    const wrapper = await montar([umBloco.lista(['Um', '<strong>Dois</strong>', 'Três'])])

    expect(wrapper.findAll('ul > li').map((li) => li.text())).toEqual(['Um', 'Dois', 'Três'])
    expect(wrapper.find('ul > li strong').exists()).toBe(true)
  })

  test('passos vira ol.ts-passos; cada item tem o número em destaque, com aria-hidden', async () => {
    const wrapper = await montar()

    const itens = wrapper.findAll('ol.ts-passos > li')
    expect(itens).toHaveLength(4)
    const numeros = wrapper.findAll('ol.ts-passos .ts-passos__n')
    expect(numeros.map((n) => n.text())).toEqual(['1', '2', '3', '4'])
    for (const numero of numeros) expect(numero.attributes('aria-hidden')).toBe('true')
    expect(itens[0]!.get('p').text()).toContain(
      'pelo menos três imagens dos produtos com suas etiquetas',
    )
  })

  test('aviso vira uma caixa com ícone decorativo e o texto', async () => {
    const wrapper = await montar()

    const avisos = wrapper.findAll('.ts-politica__aviso')
    expect(avisos).toHaveLength(2)
    expect(avisos[0]!.get('svg').attributes('aria-hidden')).toBe('true')
    expect(avisos[0]!.get('p').text()).toBe(
      'O Prazo para realização da troca ou devolução é de 7 dias, a partir do recebimento da mercadoria.',
    )
  })

  test('faq vira o Acordeao do kernel, com a primeira pergunta aberta e h2 em Perguntas Frequentes', async () => {
    const wrapper = await montar(umaPoliticaDePerguntasFrequentes().blocos)

    const botoes = wrapper.findAll('.ts-faq h2.ts-faq__pergunta > button')
    expect(botoes).toHaveLength(17)
    expect(texto(botoes[0]!.text())).toBe('TireShop tem loja física?')
    expect(botoes[0]!.attributes('aria-expanded')).toBe('true')
    expect(botoes[1]!.attributes('aria-expanded')).toBe('false')
    expect(wrapper.findAll('.ts-faq__resposta')[0]!.attributes('hidden')).toBeUndefined()
  })

  test('faq depois de um titulo de nível 2 usa h3 nas perguntas', async () => {
    const [pergunta] = umaPoliticaDePerguntasFrequentes().blocos.flatMap((bloco) =>
      bloco.tipo === 'faq' ? bloco.itens : [],
    ) as PerguntaFrequente[]
    const wrapper = await montar([umBloco.titulo(2, 'Dúvidas'), umBloco.faq([pergunta!])])

    expect(wrapper.findAll('h3.ts-faq__pergunta')).toHaveLength(1)
    expect(wrapper.findAll('h2.ts-faq__pergunta')).toHaveLength(0)
  })

  test('imagem vira figure com dimensões e alt; a legenda só aparece quando existe', async () => {
    const wrapper = await montar([umBloco.imagem('Banda de rodagem'), umBloco.imagem()])

    const figuras = wrapper.findAll('figure')
    expect(figuras).toHaveLength(2)
    expect(figuras[0]!.get('img').attributes()).toMatchObject({ width: '800', height: '450' })
    expect(figuras[0]!.get('img').attributes('alt')).toBe('Pneu')
    expect(figuras[0]!.get('figcaption').text()).toBe('Banda de rodagem')
    expect(figuras[1]!.find('figcaption').exists()).toBe(false)
  })

  test('os blocos saem na ordem recebida', async () => {
    const wrapper = await montar()

    const tags = wrapper.get('.ts-politica__texto').element.children
    expect(
      Array.from(tags).map(
        (el) => `${el.tagName.toLowerCase()}${el.className ? '.' + el.className : ''}`,
      ),
    ).toEqual([
      'p',
      'div.ts-politica__aviso',
      'div.ts-politica__aviso',
      'h2',
      'ol.ts-passos',
      'h2',
      'p',
      'h2',
      'p',
    ])
  })

  test('lista de blocos vazia não renderiza nada', async () => {
    const wrapper = await montar([])

    expect(wrapper.find('.ts-politica__texto').exists()).toBe(false)
  })

  test('o componente só aceita HtmlSeguro nos campos de HTML (tipo)', () => {
    type Props = InstanceType<typeof BlocosDeTexto>['$props']
    expectTypeOf<Props['blocos'][number]>().toEqualTypeOf<BlocoDeTexto>()
    expectTypeOf<BlocoParagrafo['html']>().toEqualTypeOf<HtmlSeguro>()
    expectTypeOf<BlocoAviso['html']>().toEqualTypeOf<HtmlSeguro>()
    expectTypeOf<BlocoLista['itens'][number]>().toEqualTypeOf<HtmlSeguro>()
    expectTypeOf<BlocoPassos['itens'][number]>().toEqualTypeOf<HtmlSeguro>()
    // @ts-expect-error string crua não é HtmlSeguro
    const cru: BlocoParagrafo = { tipo: 'paragrafo', html: '<p>x</p>' }
    expect(cru).toBeDefined()
  })
})
