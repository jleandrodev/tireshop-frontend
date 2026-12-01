import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { Imagem } from '#layers/shared'
import SobreCartaoLoja, { type LojaDoSobre } from './SobreCartaoLoja.vue'

// T-1107 · REQ-11-05: o cartão mostra a loja e leva à página dela. Os dados espelham a loja de
// Novo Hamburgo de `docs/api/examples/lojas.json` (o formato do cartão é da tela, não do contexto
// Lojas; a conversão é da página, T-1215).

function foto(): Imagem {
  const resultado = Imagem.de({
    src: '/img/lojas/novo-hamburgo/fachada.webp',
    largura: 525,
    altura: 241,
    alt: 'Fachada da TireShop Novo Hamburgo',
  })
  if (!resultado.ok) throw new Error('foto')
  return resultado.valor
}

function novoHamburgo(sobrescritas: Partial<LojaDoSobre> = {}): LojaDoSobre {
  return {
    slug: 'novo-hamburgo',
    nome: 'TireShop Autocenter Novo Hamburgo',
    telefone: '(51) 3593-8888',
    endereco: { logradouro: 'Rua Coronel Frederico Linck, 88', cidade: 'Novo Hamburgo', uf: 'RS' },
    horario: ['Segunda a Sexta das 08:00 às 18:00', 'Sábado das 08:00 às 12:00'],
    servicos: [
      'Pneus',
      'Freios',
      'Suspensão',
      'Amortecedores',
      'Molas',
      'Troca de Óleo e Filtros',
      'Regulagem de Faróis',
      'Limpeza de Ar Condicionado',
      'Conserto e Pintura de Rodas',
      'Alinhamento e Balanceamento',
      'Calibragem com Nitrogênio',
    ],
    foto: foto(),
    ...sobrescritas,
  }
}

function montar(loja = novoHamburgo()) {
  return mountSuspended(SobreCartaoLoja, { props: { loja } })
}

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

describe('SobreCartaoLoja', () => {
  test('a foto tem o texto alternativo, width, height e loading="lazy"', async () => {
    expect((await montar()).get('img').attributes()).toMatchObject({
      alt: 'Fachada da TireShop Novo Hamburgo',
      width: '525',
      height: '241',
      loading: 'lazy',
    })
  })

  test('o nome está em um h3', async () => {
    expect((await montar()).get('h3').text()).toBe('TireShop Autocenter Novo Hamburgo')
  })

  test('o telefone "(51) 3593-8888" é um link para tel:+555135938888', async () => {
    const fone = (await montar()).get('a.ts-sobre-loja__fone')

    expect(fone.text()).toBe('(51) 3593-8888')
    expect(fone.attributes('href')).toBe('tel:+555135938888')
  })

  test('o endereço está em address; os dois horários em linhas separadas', async () => {
    const wrapper = await montar()

    const endereco = wrapper.get('address')
    expect(endereco.text()).toContain('Rua Coronel Frederico Linck, 88')
    expect(endereco.text()).toContain('Novo Hamburgo/RS')
    const horario = wrapper.get('.ts-sobre-loja__horario')
    expect(horario.findAll('br')).toHaveLength(1)
    expect(texto(horario.text())).toBe(
      'Segunda a Sexta das 08:00 às 18:00Sábado das 08:00 às 12:00',
    )
  })

  test('com 11 serviços, mostra 6 e um details "Ver todos os 11 serviços" com os outros 5', async () => {
    const wrapper = await montar()

    expect(wrapper.findAll('.ts-sobre-loja__corpo > ul.ts-sobre-servicos > li')).toHaveLength(6)
    const mais = wrapper.get('details.ts-sobre-mais')
    expect(mais.get('summary').text()).toBe('Ver todos os 11 serviços')
    expect(mais.findAll('li').map((li) => li.text())).toEqual([
      'Regulagem de Faróis',
      'Limpeza de Ar Condicionado',
      'Conserto e Pintura de Rodas',
      'Alinhamento e Balanceamento',
      'Calibragem com Nitrogênio',
    ])
  })

  test('com 6 serviços ou menos, não há "Ver todos"', async () => {
    const wrapper = await montar(novoHamburgo({ servicos: ['Pneus', 'Freios'] }))

    expect(wrapper.find('details').exists()).toBe(false)
    expect(wrapper.findAll('ul.ts-sobre-servicos > li')).toHaveLength(2)
  })

  test('o botão "Conheça a loja" aponta para rotas.loja(slug), na variante da marca', async () => {
    const botao = (await montar()).get('a.ts-btn')

    expect(texto(botao.text())).toBe('Conheça a loja')
    expect(botao.attributes('href')).toBe('/lojas/novo-hamburgo')
    expect(botao.classes()).toContain('ts-btn--brand')
  })

  test('o telefone "(11) 2619.0748" (com ponto) gera tel:+551126190748', async () => {
    const wrapper = await montar(novoHamburgo({ telefone: '(11) 2619.0748' }))

    expect(wrapper.get('a.ts-sobre-loja__fone').attributes('href')).toBe('tel:+551126190748')
  })
})
