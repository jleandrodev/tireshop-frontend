import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import {
  criarFreteGatewayFalso,
  type FreteGatewayFalso,
} from '../../application/__falsos__/frete-gateway-falso'
import { SIMBOLO_FRETE_GATEWAY } from '../composables/use-entrega'
import SimuladorFrete from './SimuladorFrete.vue'

// T-0422 · REQ-04-09 (RNF-08): o bloco "Prazo e frete pelo CEP", com o `FreteGateway` falso —
// o caso de uso de verdade roda (valida o CEP antes de chamar a porta).

function montar(gateway: FreteGatewayFalso, props: Record<string, unknown> = {}) {
  return mountSuspended(SimuladorFrete, {
    props: {
      itens: [{ produtoId: '3084', quantidade: 4 }],
      hrefComoFunciona: 'https://www.tireshop.com.br/EntregaLojaFisica',
      hrefPrazoDeEntrega: '/ajuda/prazo-de-entrega',
      ...props,
    },
    global: { provide: { [SIMBOLO_FRETE_GATEWAY as unknown as string]: gateway } },
  })
}

async function digitar(wrapper: VueWrapper, valor: string): Promise<void> {
  await wrapper.get('input.ts-cep__campo').setValue(valor)
}

async function calcular(wrapper: VueWrapper): Promise<void> {
  await wrapper.get('form').trigger('submit')
  await flushPromises()
}

describe('SimuladorFrete', () => {
  test('o campo tem label, inputmode="numeric" e autocomplete="postal-code"', async () => {
    const wrapper = await montar(criarFreteGatewayFalso())

    const campo = wrapper.get('input.ts-cep__campo')
    expect(campo.attributes('inputmode')).toBe('numeric')
    expect(campo.attributes('autocomplete')).toBe('postal-code')
    expect(wrapper.get(`label[for="${campo.attributes('id')}"]`).text()).toBe('CEP')
  })

  test('digitar "80010000" mostra "80010-000" no campo', async () => {
    const wrapper = await montar(criarFreteGatewayFalso())

    await digitar(wrapper, '80010000')

    expect((wrapper.get('input.ts-cep__campo').element as HTMLInputElement).value).toBe('80010-000')
  })

  test('Calcular com CEP válido chama o caso de uso com o produto, a quantidade e endereco, e mostra o resumo em role="status"', async () => {
    const gateway = criarFreteGatewayFalso()
    const wrapper = await montar(gateway)

    await digitar(wrapper, '80010000')
    await calcular(wrapper)

    expect(gateway.chamadas).toHaveLength(1)
    expect(gateway.chamadas[0]?.cep.digitos).toBe('80010000')
    expect(gateway.chamadas[0]?.itens).toEqual([{ produtoId: '3084', quantidade: 4 }])
    expect(gateway.chamadas[0]?.tipo).toBe('endereco')
    expect(wrapper.get('[role="status"]').text()).toBe('Chega em 2 a 4 dias úteis · Frete grátis')
  })

  test('CEP incompleto mostra a mensagem, devolve o foco ao campo e não chama o caso de uso', async () => {
    const gateway = criarFreteGatewayFalso()
    const wrapper = await montar(gateway)
    document.body.appendChild(wrapper.element)

    await digitar(wrapper, '8001')
    await calcular(wrapper)

    expect(gateway.chamadas).toHaveLength(0)
    expect(wrapper.text()).toContain('Digite o CEP completo, com 8 números.')
    const campo = wrapper.get('input.ts-cep__campo')
    expect(campo.element).toBe(document.activeElement)
    expect(campo.attributes('aria-invalid')).toBe('true')
    expect(wrapper.get(`#${campo.attributes('aria-describedby')}`).text()).toBe(
      'Digite o CEP completo, com 8 números.',
    )

    wrapper.element.remove()
  })

  test('escolher "Montar em uma oficina conveniada" envia oficina, e o resultado fala da oficina', async () => {
    const gateway = criarFreteGatewayFalso()
    const wrapper = await montar(gateway)

    await wrapper.get('input[value="oficina"]').setValue(true)
    await digitar(wrapper, '80010000')
    await calcular(wrapper)

    expect(gateway.chamadas[0]?.tipo).toBe('oficina')
    expect(wrapper.get('[role="status"]').text()).toContain('na oficina conveniada')
  })

  test('as opções são um fieldset com legend, e o link "como funciona" vem por props', async () => {
    const wrapper = await montar(criarFreteGatewayFalso())

    expect(wrapper.get('fieldset legend').text()).toBe('Onde receber')
    expect(wrapper.get('fieldset a').attributes('href')).toBe(
      'https://www.tireshop.com.br/EntregaLojaFisica',
    )
    expect(wrapper.get('.ts-cep__nota a').attributes('href')).toBe('/ajuda/prazo-de-entrega')
  })

  test('enquanto calcula, o botão fica desativado e diz "Calculando…"', async () => {
    const gateway = criarFreteGatewayFalso()
    gateway.segurar()
    const wrapper = await montar(gateway)

    await digitar(wrapper, '80010000')
    await wrapper.get('form').trigger('submit')

    const botao = wrapper.get('button[type="submit"]')
    expect(botao.attributes('disabled')).toBeDefined()
    expect(botao.text()).toBe('Calculando…')

    gateway.soltar()
    await flushPromises()
    expect(wrapper.get('button[type="submit"]').text()).toBe('Calcular')
  })

  test('CepNaoAtendido mostra a mensagem do servidor', async () => {
    const gateway = criarFreteGatewayFalso()
    gateway.programarFalha({ tipo: 'CepNaoAtendido', mensagem: 'Ainda não entregamos neste CEP.' })
    const wrapper = await montar(gateway)

    await digitar(wrapper, '00000000')
    await calcular(wrapper)

    expect(wrapper.text()).toContain('Ainda não entregamos neste CEP.')
  })

  test('erro de rede mostra "Tentar de novo", que refaz o cálculo', async () => {
    const gateway = criarFreteGatewayFalso()
    gateway.programarFalha(erroDeRede('tempo esgotado'))
    const wrapper = await montar(gateway)

    await digitar(wrapper, '80010000')
    await calcular(wrapper)

    const tentar = wrapper.findAll('button').find((b) => b.text() === 'Tentar de novo')
    expect(tentar).toBeDefined()
    await tentar!.trigger('click')
    await flushPromises()
    expect(gateway.chamadas).toHaveLength(2)
  })

  test('mudar a quantidade depois do cálculo limpa o resultado', async () => {
    const wrapper = await montar(criarFreteGatewayFalso())

    await digitar(wrapper, '80010000')
    await calcular(wrapper)
    expect(wrapper.get('[role="status"]').text()).not.toBe('')

    await wrapper.setProps({ itens: [{ produtoId: '3084', quantidade: 2 }] })

    expect(wrapper.get('[role="status"]').text()).toBe('')
  })

  test('"Calcular" é o botão escuro, não o verde de ação', async () => {
    const wrapper = await montar(criarFreteGatewayFalso())

    const botao = wrapper.get('button[type="submit"]')
    expect(botao.classes()).toContain('ts-btn--ink')
    expect(botao.classes()).not.toContain('ts-btn--acao')
  })

  test('depois de calcular, localStorage, sessionStorage e cookies não contêm o CEP', async () => {
    localStorage.clear()
    sessionStorage.clear()
    const wrapper = await montar(criarFreteGatewayFalso())

    await digitar(wrapper, '80010000')
    await calcular(wrapper)

    const guardado = [
      ...Object.keys(localStorage).map((chave) => `${chave}=${localStorage.getItem(chave)}`),
      ...Object.keys(sessionStorage).map((chave) => `${chave}=${sessionStorage.getItem(chave)}`),
      document.cookie,
    ].join('|')
    expect(guardado).not.toContain('80010')
  })
})
