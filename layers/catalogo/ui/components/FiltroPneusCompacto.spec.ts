import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { umasOpcoesDeMedida } from '../../domain/__fabricas__/opcoes-de-medida'
import FiltroPneusCompacto from './FiltroPneusCompacto.vue'

// T-0510 · REQ-05-10, REQ-05-12: a mesma cascata do filtro completo (`useCascataDeMedida`,
// T-0510, extraída de `PainelPorMedida` pra não duplicar a regra), num `form` de uma linha só.
// Puramente de apresentação — só emite `buscar`, mesmo padrão de `PainelPorMedida`/`PainelPorAro`
// (T-0508): quem chama `useBuscaPneu` é a página (não depende da T-0507, só da T-0508).
// `umasOpcoesDeMedida()` (T-0501) já tem 225 → altura 45/50 e 225/45 → aro 17/18, os mesmos
// números do enunciado da task.

describe('FiltroPneusCompacto', () => {
  test('é um form com aria-label "Busca de pneus pela medida" e o rótulo "Encontre o pneu pela medida"', async () => {
    const wrapper = await mountSuspended(FiltroPneusCompacto, {
      props: { opcoes: umasOpcoesDeMedida(), estado: 'sucesso' },
    })

    const form = wrapper.find('form')
    expect(form.attributes('aria-label')).toBe('Busca de pneus pela medida')
    expect(wrapper.text()).toContain('Encontre o pneu pela medida')
  })

  test('tem os campos Largura, Altura e Aro, com rótulo só para leitor de tela', async () => {
    const wrapper = await mountSuspended(FiltroPneusCompacto, {
      props: { opcoes: umasOpcoesDeMedida(), estado: 'sucesso' },
    })

    const rotulos = wrapper.findAll('label')
    expect(rotulos.map((rotulo) => rotulo.text())).toEqual(['Largura', 'Altura', 'Aro'])
    for (const rotulo of rotulos) {
      expect(rotulo.classes()).toContain('ts-sr-only')
    }
  })

  test('a cascata é a mesma do filtro completo (largura 225 libera altura; altura 45 libera os aros 17 e 18)', async () => {
    const wrapper = await mountSuspended(FiltroPneusCompacto, {
      props: { opcoes: umasOpcoesDeMedida(), estado: 'sucesso' },
    })

    await wrapper.find('#c-largura').setValue('225')
    const altura = wrapper.find('#c-altura')
    expect((altura.element as HTMLSelectElement).disabled).toBe(false)

    await altura.setValue('45')
    const aro = wrapper.find('#c-aro')
    expect((aro.element as HTMLSelectElement).disabled).toBe(false)
    const opcoesDeAro = aro.findAll('option').filter((o) => o.attributes('value') !== '')
    expect(opcoesDeAro.map((o) => o.text())).toEqual(['17', '18'])
  })

  test('enviar com os três campos emite a busca', async () => {
    const wrapper = await mountSuspended(FiltroPneusCompacto, {
      props: { opcoes: umasOpcoesDeMedida(), estado: 'sucesso' },
    })

    await wrapper.find('#c-largura').setValue('225')
    await wrapper.find('#c-altura').setValue('45')
    await wrapper.find('#c-aro').setValue('17')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('buscar')).toEqual([[{ largura: 225, altura: 45, aro: '17' }]])
  })

  test('tem o link "Buscar por aro ou veículo" para rotas.home({ ancora: "conteudo" })', async () => {
    const wrapper = await mountSuspended(FiltroPneusCompacto, {
      props: { opcoes: umasOpcoesDeMedida(), estado: 'sucesso' },
    })

    const link = wrapper.find('a')
    expect(link.text()).toBe('Buscar por aro ou veículo')
    expect(link.attributes('href')).toBe('/#conteudo')
  })

  test('com o estado erro, esconde os campos e o botão e deixa só o link', async () => {
    const wrapper = await mountSuspended(FiltroPneusCompacto, {
      props: { opcoes: null, estado: 'erro' },
    })

    expect(wrapper.find('select').exists()).toBe(false)
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.find('a').text()).toBe('Buscar por aro ou veículo')
  })

  test('os ids usam o prefixo recebido, diferente do filtro completo', async () => {
    const wrapper = await mountSuspended(FiltroPneusCompacto, {
      props: { opcoes: umasOpcoesDeMedida(), estado: 'sucesso', prefixo: 'topo-' },
    })

    expect(wrapper.find('#topo-c-largura').exists()).toBe(true)
    expect(wrapper.find('#topo-c-altura').exists()).toBe(true)
    expect(wrapper.find('#topo-c-aro').exists()).toBe(true)
    expect(wrapper.find('#c-largura').exists()).toBe(false)
    expect(wrapper.find('#m-largura').exists()).toBe(false)
  })
})
