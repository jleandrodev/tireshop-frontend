import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { falha, naoAutorizado, ok } from '#layers/shared'
import { afterEach, describe, expect, test } from 'vitest'
import { criarContaGatewayFalso } from '../../application/__falsos__/conta-gateway-falso'
import { SIMBOLO_CONTA_GATEWAY } from '../composables/use-conta'
import FormularioEntrar from './FormularioEntrar.vue'

// T-1439 · REQ-14-09: o login. A tela não mostra credencial nenhuma.
const CREDENCIAIS = { email: 'cliente@exemplo.com.br', senha: 'Tireshop@123' }

function montar() {
  const gateway = criarContaGatewayFalso()
  return mountSuspended(FormularioEntrar, {
    global: { provide: { [SIMBOLO_CONTA_GATEWAY as unknown as string]: gateway } },
  }).then((wrapper) => ({ wrapper, gateway }))
}

describe('FormularioEntrar', () => {
  afterEach(() => {
    useState('conta:sessao').value = null
  })

  test('envia e-mail e senha e avisa que entrou', async () => {
    const { wrapper, gateway } = await montar()
    gateway.programar(
      'entrar',
      ok({ cliente: { nome: 'Marina Exemplo', email: CREDENCIAIS.email } }),
    )

    await wrapper.get('input[name="email"]').setValue(CREDENCIAIS.email)
    await wrapper.get('input[name="senha"]').setValue(CREDENCIAIS.senha)
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(gateway.chamadas[0]?.argumentos[0]).toEqual(CREDENCIAIS)
    expect(wrapper.emitted('entrou')).toHaveLength(1)
  })

  test('campos vazios mostram os erros ao lado deles, sem chamar a API', async () => {
    const { wrapper, gateway } = await montar()

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.findAll('[aria-invalid="true"]')).toHaveLength(2)
    expect(gateway.chamadas).toEqual([])
  })

  test('credenciais recusadas são anunciadas', async () => {
    const { wrapper, gateway } = await montar()
    gateway.programar('entrar', falha(naoAutorizado('E-mail ou senha incorretos.')))

    await wrapper.get('input[name="email"]').setValue('a@exemplo.com.br')
    await wrapper.get('input[name="senha"]').setValue('errada')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toBe('E-mail ou senha incorretos.')
    expect(wrapper.emitted('entrou')).toBeUndefined()
  })
})
