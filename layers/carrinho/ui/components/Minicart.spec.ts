import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { Carrinho } from '../../domain/carrinho'
import {
  NOME_DO_3084,
  umCarrinhoComoDaApi,
  umProdutoDeCarrinho,
} from '../../domain/__fabricas__/carrinho'
import Minicart from './Minicart.vue'

function texto(conteudo: string): string {
  return conteudo.replace(/\s+/g, ' ').trim()
}

// T-0609 · REQ-06-04, REQ-06-09, REQ-06-10: o minicart com itens, a quantidade e os totais, como
// vieram da API (`carrinho.json`: o 3084 com quantidade 2).
const NOME = NOME_DO_3084

function montar(props: Partial<InstanceType<typeof Minicart>['$props']> = {}) {
  return mountSuspended(Minicart, {
    props: {
      aberto: true,
      carrinho: umCarrinhoComoDaApi(),
      estado: 'sucesso',
      ...props,
    },
  })
}

function comQuantidade(quantidade: number): Carrinho {
  const resultado = Carrinho.vazio().adicionar(umProdutoDeCarrinho({ nome: 'Pneu X' }), quantidade)
  if (!resultado.ok) throw new Error('carrinho de prova inválido')
  return resultado.valor
}

describe('Minicart', () => {
  test('é um diálogo modal com o título "Seu carrinho" em h2 e o botão "Fechar o carrinho"', async () => {
    const wrapper = await montar()

    const dialogo = wrapper.find('dialog')
    expect(dialogo.element.open).toBe(true)
    expect(dialogo.find('h2').text()).toBe('Seu carrinho')
    expect(dialogo.attributes('aria-labelledby')).toBe(dialogo.find('h2').attributes('id'))
    expect(wrapper.find('button[aria-label="Fechar o carrinho"]').exists()).toBe(true)
  })

  test('mostra o item com o nome, o preço à vista de cada um e a quantidade 2', async () => {
    const wrapper = await montar()

    const item = wrapper.find('.ts-minicart__item')
    expect(item.find('.ts-minicart__nome').text()).toBe(NOME)
    expect(texto(item.find('.ts-minicart__unit').text())).toBe('R$ 502,55 à vista, cada')
    expect(item.find('output').text()).toBe('2')
  })

  test('mostra o total à vista e o total em 12x como vieram da API', async () => {
    const wrapper = await montar()

    const rodape = texto(wrapper.find('.ts-minicart__rodape').text())
    const total = wrapper.find('.ts-minicart__total')
    expect(texto(total.find('span').text())).toBe('Total à vista')
    expect(texto(total.find('strong').text())).toBe('R$ 1.005,10')
    expect(rodape).toContain('R$ 1.058,00 em até 12x sem juros')
    expect(rodape).toContain('O frete e o prazo de entrega são calculados pelo CEP, no carrinho.')
  })

  test('"Pôr mais um" emite alterar com o id e 3; "Tirar um" emite com 1', async () => {
    const wrapper = await montar()

    await wrapper.find('button[aria-label="Pôr mais um"]').trigger('click')
    await wrapper.find('button[aria-label="Tirar um"]').trigger('click')

    expect(wrapper.emitted('alterar')).toEqual([
      ['3084', 3],
      ['3084', 1],
    ])
  })

  test('com 1, "Tirar um" está travado; com 8, "Pôr mais um" está travado', async () => {
    const comUm = await montar({ carrinho: comQuantidade(1) })
    expect(comUm.find('button[aria-label="Tirar um"]').attributes('disabled')).toBeDefined()
    expect(comUm.find('button[aria-label="Pôr mais um"]').attributes('disabled')).toBeUndefined()

    const comOito = await montar({ carrinho: comQuantidade(8) })
    expect(comOito.find('button[aria-label="Pôr mais um"]').attributes('disabled')).toBeDefined()
    expect(comOito.find('button[aria-label="Tirar um"]').attributes('disabled')).toBeUndefined()
  })

  test('o seletor é um grupo "Quantidade de {nome}", com a quantidade num output aria-live', async () => {
    const wrapper = await montar()

    const grupo = wrapper.find('[role="group"]')
    expect(grupo.attributes('aria-label')).toBe(`Quantidade de ${NOME}`)
    expect(grupo.find('output').attributes('aria-live')).toBe('polite')
  })

  test('"Remover" tem aria-label "Remover {nome}" e emite remover com o id', async () => {
    const wrapper = await montar()

    const remover = wrapper.find(`button[aria-label="Remover ${NOME}"]`)
    await remover.trigger('click')

    expect(wrapper.emitted('remover')).toEqual([['3084']])
  })

  test('o aviso aparece em role="status"; "Continuar comprando" emite fechar', async () => {
    const wrapper = await montar({ aviso: `Adicionado: ${NOME}` })

    expect(wrapper.find('[role="status"]').text()).toBe(`Adicionado: ${NOME}`)
    const continuar = wrapper.findAll('button').find((b) => b.text() === 'Continuar comprando')
    await continuar?.trigger('click')
    expect(wrapper.emitted('fechar')).toBeTruthy()
  })

  test('"Ir para o carrinho" aponta para a URL de runtimeConfig.public.urlDoCarrinho', async () => {
    const wrapper = await montar()

    const link = wrapper.findAll('a').find((a) => a.text() === 'Ir para o carrinho')
    expect(link?.attributes('href')).toBe(useRuntimeConfig().public.urlDoCarrinho)
    expect(link?.classes()).toContain('ts-btn--acao')
  })
})
