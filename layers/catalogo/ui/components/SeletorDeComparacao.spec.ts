import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import type { OpcoesDoSeletor } from '../../application/listar-candidatos'
import { umProduto, umProdutoResumo } from '../../domain/__fabricas__/produto'
import type { ProdutoResumo } from '../../domain/produto-resumo'
import type { Escolhido, EstadoDaLista } from '../composables/use-comparacao'
import SeletorDeComparacao from './SeletorDeComparacao.vue'

// T-0811 · REQ-08-03, REQ-08-04, REQ-08-05: o passo "1. Escolha os pneus". O componente não busca
// nada: recebe filtro, opções, lista e escolhidos, e emite.

function sem(texto: string): string {
  return texto.replace(/\s+/g, ' ').trim()
}

function umCandidato(id: string, nome: string, marca: string): ProdutoResumo {
  return umProdutoResumo({
    id,
    nome,
    marca: { slug: marca.toLowerCase(), nome: marca },
    medida: { rotulo: '225/45 R17' },
    nota: 4.9,
  })
}

const CANDIDATOS: readonly ProdutoResumo[] = [
  umCandidato('3084', 'Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V', 'Hankook'),
  umCandidato('3026', 'Pneu Bridgestone Turanza T005 225/45 R17 91W', 'Bridgestone'),
  umCandidato('4223', 'Pneu Firestone F-700+ 225/45 R17 91W', 'Firestone'),
  umCandidato('3343', 'Pneu Fortune FSR-701 225/45 ZR17 94Y', 'Fortune'),
  umCandidato('4817', 'Pneu Bridgestone Turanza 6 225/45 R17 94W', 'Bridgestone'),
]

const OPCOES: OpcoesDoSeletor = {
  largura: [
    { valor: '205', rotulo: '205', total: 2 },
    { valor: '225', rotulo: '225', total: 6 },
  ],
  altura: [{ valor: '45', rotulo: '45', total: 6 }],
  aro: [{ valor: '17', rotulo: '17', total: 6 }],
  marca: [{ valor: 'hankook', rotulo: 'Hankook', total: 1 }],
  preco: [{ valor: '0-450', rotulo: 'Até R$ 450', total: 2 }],
}

function escolhidos(...ids: string[]): Escolhido[] {
  return ids.map((id) => ({
    id,
    nome: CANDIDATOS.find((item) => item.id === id)!.nome.replace('Pneu ', ''),
  }))
}

function montar(
  sobrescritas: Partial<{
    estado: EstadoDaLista
    escolhidos: Escolhido[]
    cheia: boolean
    candidatos: readonly ProdutoResumo[]
    erro: ReturnType<typeof erroDeRede> | null
  }> = {},
) {
  return mountSuspended(SeletorDeComparacao, {
    props: {
      filtro: { largura: '225', altura: '45', aro: '17', marca: '', preco: '' },
      opcoes: OPCOES,
      candidatos: CANDIDATOS,
      estado: 'sucesso',
      erro: null,
      escolhidos: escolhidos('3084'),
      cheia: false,
      ...sobrescritas,
    },
  })
}

describe('SeletorDeComparacao', () => {
  test('há o H2 "1. Escolha os pneus" e cinco select com label: Largura, Altura, Aro, Marca e Preço à vista', async () => {
    const wrapper = await montar()

    expect(wrapper.find('h2').text()).toBe('1. Escolha os pneus')
    const selects = wrapper.findAll('select')
    expect(selects).toHaveLength(5)
    const rotulos = selects.map((select) =>
      wrapper.find(`label[for="${select.attributes('id')}"]`).text(),
    )
    expect(rotulos).toEqual(['Largura', 'Altura', 'Aro', 'Marca', 'Preço à vista'])
    expect(selects.map((select) => select.find('option').text())).toEqual([
      'Todas as larguras',
      'Todas as alturas',
      'Todos os aros',
      'Todas as marcas',
      'Qualquer preço',
    ])
  })

  test('o filtro vem com o valor escolhido e as opções recebidas', async () => {
    const wrapper = await montar()

    const valor = (id: string) => (wrapper.find(id).element as HTMLSelectElement).value
    expect(valor('#comp-f-largura')).toBe('225')
    expect(valor('#comp-f-altura')).toBe('45')
    expect(valor('#comp-f-aro')).toBe('17')
    expect(wrapper.findAll('#comp-f-largura option').map((opcao) => opcao.text())).toEqual([
      'Todas as larguras',
      '205',
      '225',
    ])
    expect(wrapper.findAll('#comp-f-preco option').map((opcao) => opcao.text())).toEqual([
      'Qualquer preço',
      'Até R$ 450',
    ])
  })

  test('mudar um filtro emite filtrar com todos os valores', async () => {
    const wrapper = await montar()

    await wrapper.find('#comp-f-marca').setValue('hankook')

    expect(wrapper.emitted('filtrar')).toEqual([
      [{ largura: '225', altura: '45', aro: '17', marca: 'hankook', preco: '' }],
    ])
  })

  test('cada item mostra a foto (64×57, alt vazio), "Hankook · 225/45 R17", o nome sem "Pneu " e "R$ 502,55 à vista · nota 4,9"', async () => {
    const wrapper = await montar({
      candidatos: [{ ...CANDIDATOS[0]!, preco: umProduto().preco }],
    })

    const item = wrapper.find('.ts-seletor__item')
    const foto = item.find('img')
    expect(foto.attributes()).toMatchObject({ width: '64', height: '57', alt: '' })
    expect(item.find('.ts-seletor__marca').text()).toBe('Hankook · 225/45 R17')
    expect(item.find('.ts-seletor__nome').text()).toBe('Hankook Ventus Prime 2 K115 225/45 R17 91V')
    expect(sem(item.find('.ts-seletor__preco').text())).toBe('R$ 502,55 à vista · nota 4,9')
  })

  test('sem estoque e sem nota, o item diz "Sem estoque", sem preço', async () => {
    const semEstoque = umProdutoResumo({
      id: '4360',
      disponibilidade: 'sem_estoque',
      preco: undefined,
      nota: undefined,
    })
    const wrapper = await montar({ candidatos: [semEstoque] })

    expect(sem(wrapper.find('.ts-seletor__preco').text())).toBe('Sem estoque')
    expect(wrapper.find('.ts-seletor__marca').text()).toBe('')
  })

  test('o item escolhido vem marcado; marcar ou desmarcar emite alternar com o código', async () => {
    const wrapper = await montar()

    const caixas = wrapper.findAll('.ts-seletor__item input[type="checkbox"]')
    expect((caixas[0]!.element as HTMLInputElement).checked).toBe(true)
    expect((caixas[1]!.element as HTMLInputElement).checked).toBe(false)
    expect(wrapper.find('.ts-seletor__item').classes()).toContain('is-on')

    await caixas[1]!.trigger('change')
    await caixas[0]!.trigger('change')

    expect(wrapper.emitted('alternar')).toEqual([['3026'], ['3084']])
  })

  test('com 4 escolhidos, as caixas dos outros ficam com disabled, e as dos escolhidos, não', async () => {
    const wrapper = await montar({
      escolhidos: escolhidos('3084', '3026', '4223', '3343'),
      cheia: true,
    })

    const caixas = wrapper.findAll('.ts-seletor__item input[type="checkbox"]')
    expect(caixas.map((caixa) => caixa.attributes('disabled') !== undefined)).toEqual([
      false,
      false,
      false,
      false,
      true,
    ])
    expect(wrapper.findAll('.ts-seletor__item')[4]!.classes()).toContain('is-off')
  })

  test('mostra "3 de 4 escolhidos" em role="status" e uma etiqueta por escolhido, com "×" e aria-label', async () => {
    const wrapper = await montar({ escolhidos: escolhidos('3084', '3026', '4223') })

    expect(sem(wrapper.find('[role="status"]').text())).toBe('3 de 4 escolhidos')
    const etiquetas = wrapper.findAll('.ts-seletor__chip')
    expect(etiquetas).toHaveLength(3)
    const botao = etiquetas[1]!.find('button')
    expect(botao.text()).toBe('×')
    expect(botao.attributes('aria-label')).toBe(
      'Remover Bridgestone Turanza T005 225/45 R17 91W da comparação',
    )

    await botao.trigger('click')
    expect(wrapper.emitted('remover')).toEqual([['3026']])
  })

  test('"Limpar a escolha" emite limpar', async () => {
    const wrapper = await montar()

    const limpar = wrapper.findAll('button').find((botao) => botao.text() === 'Limpar a escolha')!
    await limpar.trigger('click')

    expect(wrapper.emitted('limpar')).toHaveLength(1)
  })

  test('sem itens, mostra "Nenhum pneu com esses filtros. Mude a largura, a altura, o aro, a marca ou o preço."', async () => {
    const wrapper = await montar({ estado: 'vazio', candidatos: [] })

    expect(wrapper.find('.ts-seletor__nenhum').text()).toBe(
      'Nenhum pneu com esses filtros. Mude a largura, a altura, o aro, a marca ou o preço.',
    )
    expect(wrapper.find('.ts-seletor__lista').exists()).toBe(false)
  })

  test('em erro, a mensagem com "Tentar de novo"; as etiquetas continuam', async () => {
    const wrapper = await montar({ estado: 'erro', erro: erroDeRede('x'), candidatos: [] })

    const tentar = wrapper.findAll('button').find((botao) => botao.text() === 'Tentar de novo')!
    await tentar.trigger('click')

    expect(wrapper.emitted('tentar')).toHaveLength(1)
    expect(wrapper.findAll('.ts-seletor__chip')).toHaveLength(1)
  })

  test('carregando, mostra 6 esqueletos de item', async () => {
    const wrapper = await montar({ estado: 'carregando', candidatos: [] })

    expect(wrapper.findAll('.ts-seletor__item .ts-esqueleto')).toHaveLength(6)
  })
})
