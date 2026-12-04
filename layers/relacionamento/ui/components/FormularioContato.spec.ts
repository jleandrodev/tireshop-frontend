import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import {
  criarLeadsGatewayFalso,
  type LeadsGatewayFalso,
} from '../../application/__falsos__/leads-gateway-falso'
import { SIMBOLO_LEADS_GATEWAY } from '../composables/use-relacionamento'
import FormularioContato from './FormularioContato.vue'

// T-1448 · REQ-14-17: o formulário de contato, com o `LeadsGateway` falso.
function montar(gateway: LeadsGatewayFalso) {
  return mountSuspended(FormularioContato, {
    props: { hrefPrivacidade: '/ajuda/privacidade' },
    global: { provide: { [SIMBOLO_LEADS_GATEWAY as unknown as string]: gateway } },
  })
}

async function preencher(wrapper: VueWrapper): Promise<void> {
  await wrapper.get('input[name="nome"]').setValue('Marina Exemplo')
  await wrapper.get('input[name="email"]').setValue('cliente@exemplo.com.br')
  await wrapper.get('input[name="telefone"]').setValue('41999990000')
  await wrapper.get('select[name="assunto"]').setValue('entrega')
  await wrapper.get('textarea[name="mensagem"]').setValue('Quando chega o meu pedido?')
}

async function enviar(wrapper: VueWrapper): Promise<void> {
  await wrapper.get('form').trigger('submit')
  await flushPromises()
}

describe('FormularioContato', () => {
  test('envia a mensagem e mostra a confirmação da API', async () => {
    const gateway = criarLeadsGatewayFalso()
    const wrapper = await montar(gateway)

    await preencher(wrapper)
    await enviar(wrapper)

    expect(gateway.contatos).toHaveLength(1)
    expect(wrapper.get('[role="status"]').text()).toContain('Recebemos a sua mensagem')
    expect(wrapper.find('form').exists()).toBe(false)
  })

  test('vazio, aponta os campos e não chama a porta', async () => {
    const gateway = criarLeadsGatewayFalso()
    const wrapper = await montar(gateway)

    await enviar(wrapper)

    expect(wrapper.findAll('[aria-invalid="true"]')).toHaveLength(5)
    expect(wrapper.text()).toContain('Escolha o assunto.')
    expect(gateway.contatos).toHaveLength(0)
  })

  test('falha de rede mantém o que foi escrito e avisa', async () => {
    const gateway = criarLeadsGatewayFalso()
    gateway.programarFalha(erroDeRede('tempo esgotado'))
    const wrapper = await montar(gateway)

    await preencher(wrapper)
    await enviar(wrapper)

    expect(wrapper.get('[role="alert"]').text()).toContain('Não deu para enviar')
    expect((wrapper.get('input[name="nome"]').element as HTMLInputElement).value).toBe(
      'Marina Exemplo',
    )
  })
})
