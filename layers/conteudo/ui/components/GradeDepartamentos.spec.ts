import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { umaNavegacao } from '../../domain/__fabricas__/navegacao'
import GradeDepartamentos from './GradeDepartamentos.vue'

// T-0910 · REQ-09-07: os departamentos da navegação, em grade.

const departamentos = umaNavegacao().departamentos

describe('GradeDepartamentos', () => {
  test('mostra o H2 "Pneus para cada tipo de veículo" e um link por departamento, com ícone decorativo, nome e o resumoAros', async () => {
    const wrapper = await mountSuspended(GradeDepartamentos, { props: { departamentos } })

    expect(wrapper.get('h2').text()).toBe('Pneus para cada tipo de veículo')
    const links = wrapper.findAll('a.ts-dep')
    expect(links).toHaveLength(8)
    expect(links[0]!.get('strong').text()).toBe('Carros')
    expect(links[0]!.get('span').text()).toBe('Aros 10 a 24')
    const icone = links[0]!.get('svg')
    expect(icone.attributes('aria-hidden')).toBe('true')
    expect(icone.get('use').attributes('href')).toBe('#i-mdi-car-side')
  })

  test('cada link usa o href do departamento que veio da navegação', async () => {
    const wrapper = await mountSuspended(GradeDepartamentos, { props: { departamentos } })

    expect(wrapper.findAll('a.ts-dep').map((a) => a.attributes('href'))).toEqual(
      departamentos.map((d) => d.href),
    )
  })

  test('departamento sem href não é link', async () => {
    const [primeiro, ...resto] = departamentos
    const wrapper = await mountSuspended(GradeDepartamentos, {
      props: { departamentos: [{ ...primeiro!, href: null }, ...resto] },
    })

    expect(wrapper.findAll('a.ts-dep')).toHaveLength(7)
    expect(wrapper.findAll('.ts-dep')).toHaveLength(8)
  })

  test('sem departamentos, o bloco não é renderizado', async () => {
    const wrapper = await mountSuspended(GradeDepartamentos, { props: { departamentos: [] } })

    expect(wrapper.find('section').exists()).toBe(false)
  })
})
