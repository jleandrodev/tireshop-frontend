import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import EscolhaDeNota from './EscolhaDeNota.vue'

// T-1617 · REQ-16-05
describe('EscolhaDeNota', () => {
  test('é um grupo de 5 opções com nome por estrela', async () => {
    const wrapper = await mountSuspended(EscolhaDeNota, { props: { modelValue: null } })

    expect(wrapper.get('legend').text()).toBe('Sua nota')
    const radios = wrapper.findAll('input[type="radio"]')
    expect(radios).toHaveLength(5)
    expect(new Set(radios.map((radio) => radio.attributes('name'))).size).toBe(1)
    expect(wrapper.findAll('label').map((label) => label.text())).toEqual([
      '1 estrela',
      '2 estrelas',
      '3 estrelas',
      '4 estrelas',
      '5 estrelas',
    ])
  })

  test('escolher emite a nota e pinta as estrelas até ela', async () => {
    const wrapper = await mountSuspended(EscolhaDeNota, { props: { modelValue: null } })

    await wrapper.findAll('input')[3]!.setValue()
    expect(wrapper.emitted('update:modelValue')).toEqual([[4]])

    await wrapper.setProps({ modelValue: 4 })
    expect(wrapper.findAll('.ts-blog-nota__vazia')).toHaveLength(1)
  })

  test('o erro fica ligado às opções', async () => {
    const wrapper = await mountSuspended(EscolhaDeNota, {
      props: { modelValue: null, erro: 'Escolha uma nota.' },
    })

    const radio = wrapper.get('input')
    expect(radio.attributes('aria-invalid')).toBe('true')
    expect(wrapper.get(`[id="${radio.attributes('aria-describedby')}"]`).text()).toBe(
      'Escolha uma nota.',
    )
  })
})
