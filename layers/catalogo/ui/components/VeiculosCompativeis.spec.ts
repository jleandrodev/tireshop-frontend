import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { umProduto } from '../../domain/__fabricas__/produto'
import VeiculosCompativeis from './VeiculosCompativeis.vue'

// T-0424 · REQ-04-15: tabela de veículos, com busca por modelo quando há mais de 8.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

describe('VeiculosCompativeis', () => {
  test('mostra a tabela com as colunas Fabricante, Modelo, Versão e Ano (th scope="col")', async () => {
    const wrapper = await mountSuspended(VeiculosCompativeis, { props: { produto: umProduto() } })

    const colunas = wrapper.findAll('th[scope="col"]')
    expect(colunas.map((th) => th.text())).toEqual(['Fabricante', 'Modelo', 'Versão', 'Ano'])
    expect(wrapper.findAll('tbody tr')).toHaveLength(9)
  })

  test('com 9 veículos há o campo "Buscar modelo", com rótulo para leitor de tela; com 8, não há', async () => {
    const produto = umProduto()
    const com9 = await mountSuspended(VeiculosCompativeis, { props: { produto } })
    const com8 = await mountSuspended(VeiculosCompativeis, {
      props: { produto: umProduto({ veiculos: produto.veiculos.slice(0, 8) }) },
    })

    const rotulo = com9.get('label.ts-veiculos__busca')
    expect(rotulo.get('.ts-sr-only').text()).toBe('Buscar modelo')
    expect(rotulo.find('input[type="search"]').exists()).toBe(true)
    expect(com8.find('input[type="search"]').exists()).toBe(false)
  })

  test('digitar "golf" deixa só as 2 linhas do Golf', async () => {
    const wrapper = await mountSuspended(VeiculosCompativeis, { props: { produto: umProduto() } })

    await wrapper.get('input[type="search"]').setValue('golf')

    const linhas = wrapper.findAll('tbody tr')
    expect(linhas).toHaveLength(2)
    expect(linhas.every((linha) => linha.findAll('td')[1]?.text() === 'Golf')).toBe(true)
  })

  test('busca sem resultado mostra "Nenhum veículo com esse modelo"', async () => {
    const wrapper = await mountSuspended(VeiculosCompativeis, { props: { produto: umProduto() } })

    await wrapper.get('input[type="search"]').setValue('fusca')

    expect(wrapper.find('table').exists()).toBe(false)
    expect(wrapper.text()).toContain('Nenhum veículo com esse modelo')
  })

  test('sem veículos, mostra só a mensagem padrão', async () => {
    const wrapper = await mountSuspended(VeiculosCompativeis, {
      props: { produto: umProduto({ veiculos: [] }) },
    })

    expect(wrapper.find('table').exists()).toBe(false)
    expect(wrapper.find('input').exists()).toBe(false)
    expect(texto(wrapper.get('.ts-veiculos__nota').text())).toBe(
      'Confira a medida gravada na lateral do pneu atual ou no manual do veículo.',
    )
    expect(wrapper.findAll('.ts-veiculos__nota')).toHaveLength(1)
  })

  test('com veículos, mostra a nota "Lista de referência."', async () => {
    const wrapper = await mountSuspended(VeiculosCompativeis, { props: { produto: umProduto() } })

    expect(wrapper.text()).toContain('Lista de referência.')
  })

  test('a seção tem o id "veiculos" e o H2 "Veículos compatíveis"', async () => {
    const wrapper = await mountSuspended(VeiculosCompativeis, { props: { produto: umProduto() } })

    expect(wrapper.get('section').attributes('id')).toBe('veiculos')
    expect(wrapper.get('h2').text()).toBe('Veículos compatíveis')
  })
})
