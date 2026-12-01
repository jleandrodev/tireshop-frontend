import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import {
  asAvaliacoesDoProdutoComoDaApi,
  avaliacoesEmSequencia,
  umaAvaliacao,
} from '../../domain/__fabricas__/avaliacao'
import ListaAvaliacoes from './ListaAvaliacoes.vue'

// T-0709 · REQ-07-04, REQ-07-05: "Todas as avaliações" mostra 5 por vez e conta quantas restam.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

function montar(props: Partial<InstanceType<typeof ListaAvaliacoes>['$props']> = {}) {
  return mountSuspended(ListaAvaliacoes, {
    props: { itens: asAvaliacoesDoProdutoComoDaApi(), restantes: 20, ...props },
    attachTo: document.body,
  })
}

describe('ListaAvaliacoes', () => {
  test('há o H3 "Todas as avaliações" e uma ol com 5 itens', async () => {
    const wrapper = await montar()

    expect(wrapper.get('h3').text()).toBe('Todas as avaliações')
    expect(wrapper.findAll('ol > li')).toHaveLength(5)
    expect(wrapper.get('ol').attributes('aria-live')).toBe('polite')
    wrapper.unmount()
  })

  test('cada item tem o avatar "RJ" com aria-hidden, o nome, "Sorocaba, SP · 03/08/2026" com time, as estrelas e o comentário', async () => {
    const wrapper = await montar()

    const item = wrapper.findAll('li.ts-avaliacao')[0]!
    expect(item.get('.ts-avaliacao__avatar').text()).toBe('RJ')
    expect(item.get('.ts-avaliacao__avatar').attributes('aria-hidden')).toBe('true')
    expect(item.get('.ts-avaliacao__quem strong').text()).toBe('Rafael J.')
    expect(texto(item.get('.ts-avaliacao__quem span').text())).toBe('Sorocaba, SP · 03/08/2026')
    expect(item.get('time').attributes('datetime')).toBe('2026-08-03')
    expect(item.get('.ts-avaliacao__estrelas').attributes()).toMatchObject({
      role: 'img',
      'aria-label': '5 de 5 estrelas',
    })
    expect(item.get('.ts-avaliacao__texto').text()).toBe(
      'Troquei os quatro e o consumo de combustível caiu um pouco. Satisfeito.',
    )
    wrapper.unmount()
  })

  test('avaliação sem cidade mostra só a data', async () => {
    const wrapper = await montar({ itens: [umaAvaliacao({ cidade: null })] })

    expect(texto(wrapper.get('.ts-avaliacao__quem span').text())).toBe('03/08/2026')
    wrapper.unmount()
  })

  test('o comentário é texto puro: HTML aparece escapado', async () => {
    const wrapper = await montar({ itens: [umaAvaliacao({ texto: '<img src=x>' })] })

    expect(wrapper.find('.ts-avaliacao__texto img').exists()).toBe(false)
    expect(wrapper.get('.ts-avaliacao__texto').text()).toBe('<img src=x>')
    wrapper.unmount()
  })

  test('com 20 restantes, o botão diz "Ver mais avaliações (restam 20)", é de contorno e emite mais', async () => {
    const wrapper = await montar()

    const botao = wrapper.get('button.ts-avaliacoes__mais')
    expect(texto(botao.text())).toBe('Ver mais avaliações (restam 20)')
    expect(botao.classes()).toContain('ts-btn--outline')
    expect(botao.classes()).not.toContain('ts-btn--acao')
    await botao.trigger('click')
    expect(wrapper.emitted('mais')).toHaveLength(1)
    wrapper.unmount()
  })

  test('com 0 restantes, o botão não existe', async () => {
    const wrapper = await montar({ restantes: 0 })

    expect(wrapper.find('button').exists()).toBe(false)
    wrapper.unmount()
  })

  test('enquanto carrega, o botão fica desativado e diz "Carregando…"', async () => {
    const wrapper = await montar({ carregandoMais: true })

    const botao = wrapper.get('button.ts-avaliacoes__mais')
    expect(botao.attributes('disabled')).toBeDefined()
    expect(botao.text()).toBe('Carregando…')
    wrapper.unmount()
  })

  test('com erro no "Ver mais", a lista continua e a mensagem aparece ao lado do botão', async () => {
    const wrapper = await montar({ erroAoCarregarMais: true })

    expect(wrapper.findAll('ol > li')).toHaveLength(5)
    const acoes = wrapper.get('.ts-avaliacoes__acoes')
    expect(acoes.find('button.ts-avaliacoes__mais').exists()).toBe(true)
    expect(acoes.get('[role="alert"]').text()).toBe(
      'Não foi possível carregar mais avaliações. Tente de novo.',
    )
    wrapper.unmount()
  })

  test('quando chegam novas avaliações, o foco vai à primeira nova', async () => {
    const primeiras = asAvaliacoesDoProdutoComoDaApi()
    const wrapper = await montar({ itens: primeiras })

    await wrapper.setProps({
      itens: [...primeiras, ...avaliacoesEmSequencia(5, 12)],
      restantes: 15,
    })
    await new Promise((resolver) => setTimeout(resolver, 0))

    const itens = wrapper.findAll('ol > li')
    expect(itens).toHaveLength(10)
    expect(document.activeElement).toBe(itens[5]!.element)
    expect(texto(wrapper.get('button').text())).toBe('Ver mais avaliações (restam 15)')
    wrapper.unmount()
  })
})
