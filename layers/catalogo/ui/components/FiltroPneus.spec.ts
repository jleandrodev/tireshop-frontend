import { mountSuspended } from '@nuxt/test-utils/runtime'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { nextTick } from 'vue'
import { describe, expect, test } from 'vitest'
import { OpcoesDeMedida } from '../../domain/opcoes-de-medida'
import FiltroPneus from './FiltroPneus.vue'

// T-0508 · REQ-05-01, REQ-05-02, REQ-05-03, REQ-05-04, REQ-05-07, REQ-05-09, REQ-05-12: os
// números (225 → 45/50/55/65/75; aro 17 → 10 medidas) vêm da fixture REAL
// (mocks/fixtures/busca-medidas.json, mesma que T-0501/T-0505/T-0506 usam) — não é coincidência
// com o enunciado da task. O aro "sem medida" não existe nela (todo aro real tem pelo menos uma
// medida), por isso só esse caso usa uma `OpcoesDeMedida` pequena e própria.

function opcoesReais(): OpcoesDeMedida {
  const caminho = join(process.cwd(), 'mocks', 'fixtures', 'busca-medidas.json')
  return OpcoesDeMedida.de(JSON.parse(readFileSync(caminho, 'utf8')))
}

function opcoesComAroVazio(): OpcoesDeMedida {
  return OpcoesDeMedida.de({
    larguras: [205, 225],
    alturasPorLargura: { '205': [55], '225': [45] },
    arosPorMedida: { '205/55': ['16'], '225/45': ['17'] },
    aros: ['16', '17', '19'],
  })
}

describe('FiltroPneus', () => {
  test('mostra as abas Por medida, Por aro e Por veículo, nessa ordem, com Por medida ativa', async () => {
    const wrapper = await mountSuspended(FiltroPneus, {
      props: { opcoes: opcoesReais(), estado: 'sucesso' },
    })

    const abas = wrapper.findAll('[role="tab"]')
    expect(abas.map((aba) => aba.text())).toEqual(['Por medida', 'Por aro', 'Por veículo'])
    expect(abas[0]!.attributes('aria-selected')).toBe('true')
  })

  test('sem escolha, os campos mostram 225, 45 e 17 como exemplo; Altura e Aro travados', async () => {
    const wrapper = await mountSuspended(FiltroPneus, {
      props: { opcoes: opcoesReais(), estado: 'sucesso' },
    })

    const largura = wrapper.find('#m-largura')
    const altura = wrapper.find('#m-altura')
    const aro = wrapper.find('#m-aro')
    expect(largura.find('option:disabled').text()).toBe('225')
    expect(altura.find('option:disabled').text()).toBe('45')
    expect(aro.find('option:disabled').text()).toBe('17')
    expect((largura.element as HTMLSelectElement).disabled).toBe(false)
    expect((altura.element as HTMLSelectElement).disabled).toBe(true)
    expect((aro.element as HTMLSelectElement).disabled).toBe(true)
  })

  test('escolher a largura 225 libera a Altura com 45/50/55/65/75; trocar a largura limpa a Altura e trava o Aro', async () => {
    const wrapper = await mountSuspended(FiltroPneus, {
      props: { opcoes: opcoesReais(), estado: 'sucesso' },
    })

    await wrapper.find('#m-largura').setValue('225')

    const altura = wrapper.find('#m-altura')
    expect((altura.element as HTMLSelectElement).disabled).toBe(false)
    const opcoesDeAltura = altura.findAll('option').filter((o) => o.attributes('value') !== '')
    expect(opcoesDeAltura.map((o) => o.text())).toEqual(['45', '50', '55', '65', '75'])

    await altura.setValue('45')
    expect((wrapper.find('#m-aro').element as HTMLSelectElement).disabled).toBe(false)

    await wrapper.find('#m-largura').setValue('205')
    expect((wrapper.find('#m-altura').element as HTMLSelectElement).value).toBe('')
    expect((wrapper.find('#m-altura').element as HTMLSelectElement).disabled).toBe(false)
    expect((wrapper.find('#m-aro').element as HTMLSelectElement).disabled).toBe(true)
  })

  test('enviar com os três campos emite buscar com 225, 45 e "17"; botão nunca disabled; campos required', async () => {
    const wrapper = await mountSuspended(FiltroPneus, {
      props: { opcoes: opcoesReais(), estado: 'sucesso' },
    })

    await wrapper.find('#m-largura').setValue('225')
    await wrapper.find('#m-altura').setValue('45')
    await wrapper.find('#m-aro').setValue('17')
    await wrapper.find('#painel-medida form').trigger('submit')

    expect(wrapper.emitted('buscar')).toEqual([[{ largura: 225, altura: 45, aro: '17' }]])
    const botao = wrapper.find('#painel-medida button[type="submit"]')
    expect(botao.attributes('disabled')).toBeUndefined()
    expect(wrapper.find('#m-largura').attributes('required')).toBe('')
    expect(wrapper.find('#m-altura').attributes('required')).toBe('')
    expect(wrapper.find('#m-aro').attributes('required')).toBe('')
  })

  test('na aba Por aro, escolher Aro 17 libera Largura/altura com 10 medidas', async () => {
    const wrapper = await mountSuspended(FiltroPneus, {
      props: { opcoes: opcoesReais(), estado: 'sucesso' },
    })

    await wrapper.find('#aba-aro').trigger('click')
    await wrapper.find('#a-aro').setValue('17')

    const medida = wrapper.find('#a-medida')
    expect((medida.element as HTMLSelectElement).disabled).toBe(false)
    const opcoesDeMedida = medida.findAll('option').filter((o) => o.attributes('value') !== '')
    expect(opcoesDeMedida).toHaveLength(10)
  })

  test('um aro sem medida mostra "Sem medidas neste aro"', async () => {
    const wrapper = await mountSuspended(FiltroPneus, {
      props: { opcoes: opcoesComAroVazio(), estado: 'sucesso' },
    })

    await wrapper.find('#aba-aro').trigger('click')
    await wrapper.find('#a-aro').setValue('19')

    expect(wrapper.find('#a-medida option:disabled').text()).toBe('Sem medidas neste aro')
  })

  test('com inicial de medida (225, 45, "17"), os três campos vêm selecionados', async () => {
    const wrapper = await mountSuspended(FiltroPneus, {
      props: {
        opcoes: opcoesReais(),
        estado: 'sucesso',
        inicial: { largura: 225, altura: 45, aro: '17' },
      },
    })

    expect((wrapper.find('#m-largura').element as HTMLSelectElement).value).toBe('225')
    expect((wrapper.find('#m-altura').element as HTMLSelectElement).value).toBe('45')
    expect((wrapper.find('#m-aro').element as HTMLSelectElement).value).toBe('17')
  })

  test('com inicial de aro ("17"), a aba Por aro vem ativa com Aro 17', async () => {
    const wrapper = await mountSuspended(FiltroPneus, {
      props: { opcoes: opcoesReais(), estado: 'sucesso', inicial: { aro: '17' } },
    })

    expect(wrapper.find('#aba-aro').attributes('aria-selected')).toBe('true')
    expect((wrapper.find('#a-aro').element as HTMLSelectElement).value).toBe('17')
  })

  test('com abaInicial="aro" explícito (sem inicial.aro), a aba Por aro vem ativa', async () => {
    const wrapper = await mountSuspended(FiltroPneus, {
      props: { opcoes: opcoesReais(), estado: 'sucesso', abaInicial: 'aro' },
    })

    expect(wrapper.find('#aba-aro').attributes('aria-selected')).toBe('true')
  })

  test('com o estado erro, mostra "Não foi possível carregar as medidas." e "Tentar de novo"', async () => {
    const wrapper = await mountSuspended(FiltroPneus, {
      props: { opcoes: null, estado: 'erro' },
    })

    expect(wrapper.text()).toContain('Não foi possível carregar as medidas.')
    const botao = wrapper.find('button')
    expect(botao.text()).toBe('Tentar de novo')

    await botao.trigger('click')
    expect(wrapper.emitted('tentarDeNovo')).toHaveLength(1)
  })

  test('com o estado carregando, os campos ficam travados', async () => {
    const wrapper = await mountSuspended(FiltroPneus, {
      props: { opcoes: null, estado: 'carregando' },
    })

    expect((wrapper.find('#m-largura').element as HTMLSelectElement).disabled).toBe(true)
    expect((wrapper.find('#m-altura').element as HTMLSelectElement).disabled).toBe(true)
    expect((wrapper.find('#m-aro').element as HTMLSelectElement).disabled).toBe(true)
  })

  test('cada aba tem o link "Onde encontro a medida?" para rotas.home({ ancora: "faq-medida" })', async () => {
    const wrapper = await mountSuspended(FiltroPneus, {
      props: { opcoes: opcoesReais(), estado: 'sucesso' },
    })
    await nextTick()

    const links = wrapper.findAll('a').filter((a) => a.text() === 'Onde encontro a medida?')
    expect(links.length).toBeGreaterThanOrEqual(2)
    for (const link of links) {
      expect(link.attributes('href')).toBe('/#faq-medida')
    }
  })
})
