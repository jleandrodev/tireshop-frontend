import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { Carrinho } from '../../domain/carrinho'
import { umCarrinhoComoDaApi } from '../../domain/__fabricas__/carrinho'
import Minicart from './Minicart.vue'

function texto(conteudo: string): string {
  return conteudo.replace(/\s+/g, ' ').trim()
}

// T-0610 · REQ-06-11, REQ-06-13: vazio, carregando, erro ao carregar, erro numa alteração e
// totais esperando a resposta (padrão P7).
function montar(props: Partial<InstanceType<typeof Minicart>['$props']>) {
  return mountSuspended(Minicart, {
    props: { aberto: true, carrinho: Carrinho.vazio(), estado: 'sucesso', ...props },
  })
}

describe('Minicart, estados', () => {
  test('vazio: mensagem, texto de apoio e "Buscar pela medida"; sem totais nem "Ir para o carrinho"', async () => {
    const wrapper = await montar({})

    const conteudo = texto(wrapper.text())
    expect(conteudo).toContain('Seu carrinho está vazio.')
    expect(conteudo).toContain('Escolha a largura, a altura e o aro')
    expect(wrapper.findAll('button').some((b) => b.text() === 'Buscar pela medida')).toBe(true)
    expect(conteudo).not.toContain('Total à vista')
    expect(conteudo).not.toContain('Ir para o carrinho')
  })

  test('"Buscar pela medida" emite buscar-pela-medida', async () => {
    const wrapper = await montar({})

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Buscar pela medida')
      ?.trigger('click')

    expect(wrapper.emitted('buscar-pela-medida')).toHaveLength(1)
  })

  test('carregando: esqueleto de itens, sem a mensagem de vazio', async () => {
    const wrapper = await montar({ estado: 'carregando' })

    expect(wrapper.findAll('.ts-esqueleto').length).toBeGreaterThan(0)
    expect(wrapper.text()).not.toContain('Seu carrinho está vazio.')
  })

  test('erro ao carregar: mensagem e "Tentar de novo", que emite tentar', async () => {
    const wrapper = await montar({ estado: 'erro', erro: 'caiu' })

    expect(wrapper.text()).toContain('Não foi possível carregar o carrinho.')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Tentar de novo')
      ?.trigger('click')
    expect(wrapper.emitted('tentar')).toHaveLength(1)
  })

  test('erro numa alteração: os itens continuam, e a mensagem está em role="alert"', async () => {
    const wrapper = await montar({
      carrinho: umCarrinhoComoDaApi(),
      erro: 'Não foi possível atualizar o carrinho. Tente de novo.',
    })

    expect(wrapper.findAll('.ts-minicart__item')).toHaveLength(1)
    expect(wrapper.find('[role="alert"]').text()).toBe(
      'Não foi possível atualizar o carrinho. Tente de novo.',
    )
  })

  test('com atualizando, os totais ficam esmaecidos e com aria-busy="true"', async () => {
    const wrapper = await montar({ carrinho: umCarrinhoComoDaApi(), atualizando: true })

    const totais = wrapper.find('[data-totais]')
    expect(totais.classes()).toContain('ts-minicart__totais--desatualizados')
    expect(totais.attributes('aria-busy')).toBe('true')
  })
})
