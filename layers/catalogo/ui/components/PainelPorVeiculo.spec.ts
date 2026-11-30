import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { Medida } from '../../domain/medida'
import type { OpcoesDeVeiculo } from '../../domain/opcoes-de-veiculo'
import PainelPorVeiculo from './PainelPorVeiculo.vue'

// T-0509 · REQ-05-05, REQ-05-12 (contrato em proposta): a cascata marca → modelo → versão →
// medida chega por prop, igual a `PainelPorMedida`/`PainelPorAro` (T-0508) — quem chama
// `useBuscaPneu().carregarVeiculos` é a página (T-0512); este painel só emite `carregar` com o
// filtro e espera a resposta de volta via prop. Os valores (28 fabricantes, 7 modelos da
// Hyundai, "1.8 · 2014 a 2017", 225/45 R17) são os de `mocks/fixtures/busca-veiculos.json`
// (mesma fixture real de T-0506/T-0507), copiados aqui porque o painel não lê fixture — só
// recebe `OpcoesDeVeiculo` por prop, igual a `PainelPorMedida` recebe `OpcoesDeMedida`.

function umaMedida(largura: number, altura: number, aro: string): Medida {
  const resultado = Medida.de({ largura, altura, aro })
  if (!resultado.ok) throw new Error('medida de prova inválida')
  return resultado.valor
}

const BASE = {
  aviso: 'Não achou seu veículo? Busque pela medida escrita na lateral do pneu.',
  ilustrativo: true,
}

const MODELOS_HYUNDAI = ['Creta', 'Elantra', 'New Creta', 'Veloster', 'i20', 'i30', 'i30 - i30 CW']

function soFabricantes(): OpcoesDeVeiculo {
  return { ...BASE, fabricantes: ['Hyundai', 'Toyota'] }
}

function comModelos(): OpcoesDeVeiculo {
  return { ...BASE, fabricantes: ['Hyundai', 'Toyota'], modelos: MODELOS_HYUNDAI }
}

function comVersoes(): OpcoesDeVeiculo {
  return {
    ...BASE,
    fabricantes: ['Hyundai', 'Toyota'],
    modelos: MODELOS_HYUNDAI,
    versoes: [{ versao: '1.8', ano: '2014 a 2017', medidas: [umaMedida(225, 45, '17')] }],
  }
}

function comVersaoDeDuasMedidas(): OpcoesDeVeiculo {
  return {
    ...BASE,
    fabricantes: ['Hyundai'],
    modelos: ['i30'],
    versoes: [
      {
        versao: '1.8',
        ano: '2014 a 2017',
        medidas: [umaMedida(225, 45, '17'), umaMedida(225, 45, '18')],
      },
    ],
  }
}

describe('PainelPorVeiculo', () => {
  test('mostra Marca, Modelo, "Versão e ano" e Medida; só Marca começa liberada, com os fabricantes', async () => {
    const wrapper = await mountSuspended(PainelPorVeiculo, {
      props: { veiculos: soFabricantes(), estado: 'sucesso', ativo: true },
    })

    const rotulos = wrapper.findAll('label').map((label) => label.text())
    expect(rotulos).toEqual(['Marca', 'Modelo', 'Versão e ano', 'Medida'])

    expect((wrapper.find('#v-marca').element as HTMLSelectElement).disabled).toBe(false)
    expect((wrapper.find('#v-modelo').element as HTMLSelectElement).disabled).toBe(true)
    expect((wrapper.find('#v-versao').element as HTMLSelectElement).disabled).toBe(true)
    expect((wrapper.find('#v-medida').element as HTMLSelectElement).disabled).toBe(true)

    const opcoesDeMarca = wrapper
      .find('#v-marca')
      .findAll('option')
      .filter((o) => o.attributes('value') !== '')
    expect(opcoesDeMarca.map((o) => o.text())).toEqual(['Hyundai', 'Toyota'])
  })

  test('escolher "Hyundai" pede os modelos; recebidos, libera Modelo com os 7', async () => {
    const wrapper = await mountSuspended(PainelPorVeiculo, {
      props: { veiculos: soFabricantes(), estado: 'sucesso', ativo: true },
    })

    await wrapper.find('#v-marca').setValue('Hyundai')

    expect(wrapper.emitted('carregar')!.at(-1)).toEqual([{ fabricante: 'Hyundai' }])
    expect((wrapper.find('#v-modelo').element as HTMLSelectElement).disabled).toBe(true)

    await wrapper.setProps({ veiculos: comModelos() })

    const modelo = wrapper.find('#v-modelo')
    expect((modelo.element as HTMLSelectElement).disabled).toBe(false)
    const opcoesDeModelo = modelo.findAll('option').filter((o) => o.attributes('value') !== '')
    expect(opcoesDeModelo).toHaveLength(7)
    expect(opcoesDeModelo.map((o) => o.text())).toEqual(MODELOS_HYUNDAI)
  })

  test('escolher "i30" pede as versões; recebidas, libera "Versão e ano" com "1.8 · 2014 a 2017"', async () => {
    const wrapper = await mountSuspended(PainelPorVeiculo, {
      props: { veiculos: comModelos(), estado: 'sucesso', ativo: true },
    })
    await wrapper.find('#v-marca').setValue('Hyundai')
    await wrapper.find('#v-modelo').setValue('i30')

    expect(wrapper.emitted('carregar')!.at(-1)).toEqual([{ fabricante: 'Hyundai', modelo: 'i30' }])

    await wrapper.setProps({ veiculos: comVersoes() })

    const versao = wrapper.find('#v-versao')
    expect((versao.element as HTMLSelectElement).disabled).toBe(false)
    const opcoesDeVersao = versao.findAll('option').filter((o) => o.attributes('value') !== '')
    expect(opcoesDeVersao.map((o) => o.text())).toEqual(['1.8 · 2014 a 2017'])
  })

  test('escolher a versão libera Medida; havendo uma medida só (225/45 R17), ela já vem escolhida', async () => {
    const wrapper = await mountSuspended(PainelPorVeiculo, {
      props: { veiculos: comVersoes(), estado: 'sucesso', ativo: true },
    })
    await wrapper.find('#v-marca').setValue('Hyundai')
    await wrapper.find('#v-modelo').setValue('i30')
    await wrapper.find('#v-versao').setValue('1.8 · 2014 a 2017')

    const medida = wrapper.find('#v-medida')
    expect((medida.element as HTMLSelectElement).disabled).toBe(false)
    expect((medida.element as HTMLSelectElement).value).toBe('225/45 R17')
  })

  test('com duas medidas na versão, Medida fica liberada mas sem escolha automática', async () => {
    const wrapper = await mountSuspended(PainelPorVeiculo, {
      props: { veiculos: comVersaoDeDuasMedidas(), estado: 'sucesso', ativo: true },
    })
    await wrapper.find('#v-marca').setValue('Hyundai')
    await wrapper.find('#v-modelo').setValue('i30')
    await wrapper.find('#v-versao').setValue('1.8 · 2014 a 2017')

    const medida = wrapper.find('#v-medida')
    expect((medida.element as HTMLSelectElement).disabled).toBe(false)
    expect((medida.element as HTMLSelectElement).value).toBe('')
  })

  test('enviar emite a busca com a medida escolhida', async () => {
    const wrapper = await mountSuspended(PainelPorVeiculo, {
      props: { veiculos: comVersoes(), estado: 'sucesso', ativo: true },
    })
    await wrapper.find('#v-marca').setValue('Hyundai')
    await wrapper.find('#v-modelo').setValue('i30')
    await wrapper.find('#v-versao').setValue('1.8 · 2014 a 2017')

    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('buscar')).toEqual([[{ largura: 225, altura: 45, aro: '17' }]])
  })

  test('trocar a marca limpa e trava Modelo, Versão e Medida', async () => {
    const wrapper = await mountSuspended(PainelPorVeiculo, {
      props: { veiculos: comVersoes(), estado: 'sucesso', ativo: true },
    })
    await wrapper.find('#v-marca').setValue('Hyundai')
    await wrapper.find('#v-modelo').setValue('i30')
    await wrapper.find('#v-versao').setValue('1.8 · 2014 a 2017')

    await wrapper.find('#v-marca').setValue('Toyota')

    expect((wrapper.find('#v-modelo').element as HTMLSelectElement).value).toBe('')
    expect((wrapper.find('#v-modelo').element as HTMLSelectElement).disabled).toBe(true)
    expect((wrapper.find('#v-versao').element as HTMLSelectElement).disabled).toBe(true)
    expect((wrapper.find('#v-medida').element as HTMLSelectElement).disabled).toBe(true)
  })

  test('o aviso recebido da API aparece abaixo dos campos', async () => {
    const wrapper = await mountSuspended(PainelPorVeiculo, {
      props: { veiculos: soFabricantes(), estado: 'sucesso', ativo: true },
    })

    expect(wrapper.text()).toContain(
      'Não achou seu veículo? Busque pela medida escrita na lateral do pneu.',
    )
  })

  test('falha ao carregar mostra a mensagem com "Tentar de novo", só neste painel', async () => {
    const wrapper = await mountSuspended(PainelPorVeiculo, {
      props: { veiculos: null, estado: 'erro', ativo: true },
    })

    expect(wrapper.text()).toContain('Não foi possível carregar os veículos.')
    const botao = wrapper.find('button')
    expect(botao.text()).toBe('Tentar de novo')

    await botao.trigger('click')
    expect(wrapper.emitted('carregar')!.at(-1)).toEqual([{}])
  })

  test('"Tentar de novo" repete o último filtro pedido (não sempre o inicial)', async () => {
    const wrapper = await mountSuspended(PainelPorVeiculo, {
      props: { veiculos: comModelos(), estado: 'sucesso', ativo: true },
    })
    await wrapper.find('#v-marca').setValue('Hyundai')
    await wrapper.find('#v-modelo').setValue('i30')

    await wrapper.setProps({ estado: 'erro' })
    await wrapper.find('button').trigger('click')

    expect(wrapper.emitted('carregar')!.at(-1)).toEqual([{ fabricante: 'Hyundai', modelo: 'i30' }])
  })

  test('só pede os fabricantes quando a aba fica ativa a primeira vez', async () => {
    const wrapper = await mountSuspended(PainelPorVeiculo, {
      props: { veiculos: null, estado: 'ocioso', ativo: false },
    })
    expect(wrapper.emitted('carregar')).toBeUndefined()

    await wrapper.setProps({ ativo: true })
    expect(wrapper.emitted('carregar')).toEqual([[{}]])

    await wrapper.setProps({ ativo: false })
    await wrapper.setProps({ ativo: true })
    expect(wrapper.emitted('carregar')).toEqual([[{}]])
  })
})
