import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import BuscaPorMedida from './BuscaPorMedida.vue'

// T-0511 · REQ-05-11: `BuscaPorMedida` (T-0206) só emite o texto digitado — interpretar a medida
// e navegar é do módulo 05 (`useBuscaPneu().buscarPorTexto`, chamado pelo layout padrão). A
// mensagem de erro chega por prop (`mensagemDeErro`), porque quem decide se o texto é válido é
// quem chama, não este componente.

describe('BuscaPorMedida', () => {
  test('enviar "225/45R17" emite buscar com o texto; campo vazio não emite', async () => {
    const wrapper = await mountSuspended(BuscaPorMedida)

    await wrapper.get('input').setValue('225/45R17')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('buscar')).toEqual([['225/45R17']])
  })

  test('sem mensagemDeErro, o campo não tem aria-invalid nem aria-describedby', async () => {
    const wrapper = await mountSuspended(BuscaPorMedida)

    const input = wrapper.get('input')
    expect(input.attributes('aria-invalid')).toBeUndefined()
    expect(input.attributes('aria-describedby')).toBeUndefined()
  })

  test('com mensagemDeErro, o campo fica aria-invalid e ligado à mensagem por aria-describedby', async () => {
    const mensagem = 'Digite a medida como está no pneu, por exemplo 225/45R17.'
    const wrapper = await mountSuspended(BuscaPorMedida, {
      props: { mensagemDeErro: mensagem },
    })

    const input = wrapper.get('input')
    expect(input.attributes('aria-invalid')).toBe('true')
    const idDaMensagem = input.attributes('aria-describedby')
    expect(idDaMensagem).toBeTruthy()

    const elementoDaMensagem = wrapper.get(`#${idDaMensagem}`)
    expect(elementoDaMensagem.text()).toBe(mensagem)
  })
})
