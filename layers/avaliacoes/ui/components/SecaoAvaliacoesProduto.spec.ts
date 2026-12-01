import { mountSuspended } from '@nuxt/test-utils/runtime'
import { clearNuxtData } from '#imports'
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarAvaliacoesGatewayFalso } from '../../application/__falsos__/avaliacoes-gateway-falso'
import { umResumo } from '../../domain/__fabricas__/avaliacao'
import { SIMBOLO_AVALIACOES_GATEWAY } from '../composables/use-avaliacoes'
import SecaoAvaliacoesProduto from './SecaoAvaliacoesProduto.vue'

// T-0711 · REQ-07-03..REQ-07-07: os quatro estados da seção de avaliações do produto.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

async function montar(gateway: ReturnType<typeof criarAvaliacoesGatewayFalso>, esperar = true) {
  const wrapper = await mountSuspended(SecaoAvaliacoesProduto, {
    props: { produtoId: '3084' },
    global: { provide: { [SIMBOLO_AVALIACOES_GATEWAY as unknown as string]: gateway } },
  })
  montados.push(wrapper)
  if (esperar) await flushPromises()
  return wrapper
}

// O `useAsyncData` guarda o dado pela chave enquanto houver componente montado com ela: cada
// teste desmonta o que montou e limpa o cache, para não herdar o resultado do anterior.
const montados: Array<{ unmount: () => void }> = []

beforeEach(() => {
  clearNuxtData()
})

afterEach(() => {
  for (const montado of montados.splice(0)) montado.unmount()
  clearNuxtData()
})

describe('SecaoAvaliacoesProduto', () => {
  test('carregando: esqueleto da nota e de 2 depoimentos', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    gateway.segurar()

    const wrapper = await montar(gateway, false)

    expect(wrapper.findAll('.ts-esqueleto')).toHaveLength(3)
    expect(wrapper.find('.ts-nota').exists()).toBe(false)
    gateway.soltar()
  })

  test('sucesso: nota 4,9, a legenda da Trustvox, 6 depoimentos e a lista com 5 e "restam 20"', async () => {
    const wrapper = await montar(criarAvaliacoesGatewayFalso())

    expect(wrapper.findAll('.ts-nota p').map((p) => texto(p.text()))).toEqual([
      '4,9 de 5',
      '31 avaliações de compras verificadas, pela Trustvox.',
    ])
    expect(wrapper.findAll('figure.ts-depoimento')).toHaveLength(6)
    expect(wrapper.get('h3').text()).toBe('Todas as avaliações')
    expect(wrapper.findAll('ol > li')).toHaveLength(5)
    expect(texto(wrapper.get('button.ts-avaliacoes__mais').text())).toBe(
      'Ver mais avaliações (restam 20)',
    )
  })

  test('"Ver mais" acrescenta 5 e atualiza o N', async () => {
    const wrapper = await montar(criarAvaliacoesGatewayFalso())

    await wrapper.get('button.ts-avaliacoes__mais').trigger('click')
    await flushPromises()

    expect(wrapper.findAll('ol > li')).toHaveLength(10)
    expect(texto(wrapper.get('button.ts-avaliacoes__mais').text())).toBe(
      'Ver mais avaliações (restam 15)',
    )
  })

  test('erro no resumo: a mensagem e "Tentar de novo", que refaz a chamada', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    gateway.programarFalha('resumoDoProduto', erroDeRede('a API respondeu 500'))
    const wrapper = await montar(gateway)

    const botao = wrapper.get('.ts-estado-erro button')
    expect(botao.text()).toBe('Tentar de novo')
    await botao.trigger('click')
    await flushPromises()

    expect(wrapper.find('.ts-estado-erro').exists()).toBe(false)
    expect(wrapper.findAll('figure.ts-depoimento')).toHaveLength(6)
  })

  test('erro só na lista: o carrossel fica, e a lista mostra o próprio erro', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    gateway.programarFalha('doProduto', erroDeRede('a API respondeu 500'))

    const wrapper = await montar(gateway)

    expect(wrapper.findAll('figure.ts-depoimento')).toHaveLength(6)
    expect(wrapper.get('.ts-avaliacoes .ts-estado-erro').text()).toContain('Tentar de novo')
  })

  test('erro no "Ver mais": as 5 continuam, com a mensagem ao lado do botão', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    const wrapper = await montar(gateway)
    gateway.programarFalha('doProduto', erroDeRede('a API respondeu 500'))

    await wrapper.get('button.ts-avaliacoes__mais').trigger('click')
    await flushPromises()

    expect(wrapper.findAll('ol > li')).toHaveLength(5)
    expect(wrapper.find('.ts-avaliacoes__acoes [role="alert"]').exists()).toBe(true)
  })

  test('produto sem avaliações (total 0): nada é renderizado', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    gateway.programarResumoDoProduto(umResumo({ total: 0, destaques: [] }))
    gateway.programarLista([], 0)

    const wrapper = await montar(gateway)

    expect(wrapper.find('.ts-reputacao').exists()).toBe(false)
    expect(wrapper.find('.ts-avaliacoes').exists()).toBe(false)
    expect(wrapper.find('.ts-estado-erro').exists()).toBe(false)
  })

  test('com 6 ou menos, mostra o carrossel sem a lista', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    gateway.programarResumoDoProduto(umResumo({ total: 6 }))
    gateway.programarLista([], 6)

    const wrapper = await montar(gateway)

    expect(wrapper.findAll('figure.ts-depoimento')).toHaveLength(6)
    expect(wrapper.find('.ts-avaliacoes').exists()).toBe(false)
  })

  test('1 avaliação: a legenda fica no singular', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    gateway.programarResumoDoProduto(
      umResumo({ total: 1, destaques: umResumo().destaques.slice(0, 1) }),
    )
    gateway.programarLista([], 1)

    const wrapper = await montar(gateway)

    expect(texto(wrapper.get('.ts-nota').text())).toContain(
      '1 avaliação de compra verificada, pela Trustvox.',
    )
  })
})
