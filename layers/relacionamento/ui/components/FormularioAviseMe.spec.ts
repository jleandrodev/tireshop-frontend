import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import {
  criarLeadsGatewayFalso,
  type LeadsGatewayFalso,
} from '../../application/__falsos__/leads-gateway-falso'
import { SIMBOLO_LEADS_GATEWAY } from '../composables/use-relacionamento'
import FormularioAviseMe from './FormularioAviseMe.vue'

// T-0423 · REQ-04-20, REQ-04-21 (RNF-08): o Avise-me, com o `LeadsGateway` falso — o caso de uso
// de verdade roda (valida o e-mail antes de chamar a porta).

function montar(gateway: LeadsGatewayFalso) {
  return mountSuspended(FormularioAviseMe, {
    props: { produtoId: '4360' },
    global: { provide: { [SIMBOLO_LEADS_GATEWAY as unknown as string]: gateway } },
  })
}

async function enviar(wrapper: VueWrapper, email: string): Promise<void> {
  await wrapper.get('input[type="email"]').setValue(email)
  await wrapper.get('form').trigger('submit')
  await flushPromises()
}

describe('FormularioAviseMe', () => {
  test('o campo de e-mail tem label, type="email" e autocomplete="email"', async () => {
    const wrapper = await montar(criarLeadsGatewayFalso())

    const campo = wrapper.get('input')
    expect(campo.attributes('type')).toBe('email')
    expect(campo.attributes('autocomplete')).toBe('email')
    expect(wrapper.get(`label[for="${campo.attributes('id')}"]`).text()).toBe('Seu e-mail')
  })

  test('enviar "cliente@exemplo.com.br" chama o caso de uso com o código do produto e mostra a confirmação em role="status"', async () => {
    const gateway = criarLeadsGatewayFalso()
    const wrapper = await montar(gateway)

    await enviar(wrapper, 'cliente@exemplo.com.br')

    expect(gateway.chamadasDeAviso).toHaveLength(1)
    expect(gateway.chamadasDeAviso[0]?.produtoId).toBe('4360')
    expect(wrapper.get('[role="status"]').text()).toBe(
      'Pronto: avisamos cliente@exemplo.com.br assim que o pneu voltar ao estoque.',
    )
  })

  test('"cliente@" mostra o erro ligado ao campo (aria-describedby) e não chama o caso de uso', async () => {
    const gateway = criarLeadsGatewayFalso()
    const wrapper = await montar(gateway)
    document.body.appendChild(wrapper.element)

    await enviar(wrapper, 'cliente@')

    expect(gateway.chamadasDeAviso).toHaveLength(0)
    const campo = wrapper.get('input')
    expect(campo.attributes('aria-invalid')).toBe('true')
    expect(wrapper.get(`#${campo.attributes('aria-describedby')}`).text()).toBe(
      'Digite um e-mail válido, como nome@exemplo.com.br.',
    )
    expect(campo.element).toBe(document.activeElement)

    wrapper.element.remove()
  })

  test('recusa do servidor (EmailInvalido) aparece no campo, com a mensagem dele', async () => {
    const gateway = criarLeadsGatewayFalso()
    gateway.programarFalhaDoAviso({ tipo: 'EmailInvalido', motivo: 'Este e-mail não recebe.' })
    const wrapper = await montar(gateway)

    await enviar(wrapper, 'cliente@exemplo.com.br')

    expect(wrapper.text()).toContain('Este e-mail não recebe.')
  })

  test('enquanto envia, o botão "Avise-me" fica desativado', async () => {
    const gateway = criarLeadsGatewayFalso()
    gateway.segurarAviso()
    const wrapper = await montar(gateway)

    await wrapper.get('input').setValue('cliente@exemplo.com.br')
    await wrapper.get('form').trigger('submit')

    const botao = wrapper.get('button[type="submit"]')
    expect(botao.text()).toBe('Avise-me')
    expect(botao.attributes('disabled')).toBeDefined()

    gateway.soltarAviso()
    await flushPromises()
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeUndefined()
  })

  test('erro de rede mostra a mensagem e "Tentar de novo", mantendo o e-mail digitado', async () => {
    const gateway = criarLeadsGatewayFalso()
    gateway.programarFalhaDoAviso(erroDeRede('tempo esgotado'))
    const wrapper = await montar(gateway)

    await enviar(wrapper, 'cliente@exemplo.com.br')

    expect(wrapper.text()).toContain('Não deu para registrar o aviso agora.')
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('cliente@exemplo.com.br')
    const tentar = wrapper.findAll('button').find((b) => b.text() === 'Tentar de novo')
    await tentar!.trigger('click')
    await flushPromises()
    expect(gateway.chamadasDeAviso).toHaveLength(2)
  })

  test('o botão usa ts-btn--acao (confirmar)', async () => {
    const wrapper = await montar(criarLeadsGatewayFalso())

    expect(wrapper.get('button[type="submit"]').classes()).toContain('ts-btn--acao')
  })

  test('depois de enviar, nenhum armazenamento do navegador contém o e-mail', async () => {
    localStorage.clear()
    sessionStorage.clear()
    const wrapper = await montar(criarLeadsGatewayFalso())

    await enviar(wrapper, 'cliente@exemplo.com.br')

    const guardado = [
      ...Object.keys(localStorage).map((chave) => `${chave}=${localStorage.getItem(chave)}`),
      ...Object.keys(sessionStorage).map((chave) => `${chave}=${sessionStorage.getItem(chave)}`),
      document.cookie,
    ].join('|')
    expect(guardado).not.toContain('cliente@exemplo.com.br')
  })
})
