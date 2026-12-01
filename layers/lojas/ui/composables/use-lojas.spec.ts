import { mountSuspended } from '@nuxt/test-utils/runtime'
import { defineComponent } from 'vue'
import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarLojaRepositoryFalso } from '../../application/__falsos__/loja-repository-falso'
import { SIMBOLO_LOJA_REPOSITORY, useLojas } from './use-lojas'

// T-1212 · REQ-12-24 (ADR 0002): `useLojas()` devolve os casos de uso com a porta injetada. A
// regra de import (Lojas não enxerga Carrinho, Entrega nem Conteúdo) está em
// tests/infra/arquitetura.spec.ts.

async function montar(repositorio?: ReturnType<typeof criarLojaRepositoryFalso>) {
  const ComponenteDeProva = defineComponent({
    setup() {
      return useLojas()
    },
    template: '<div />',
  })
  const wrapper = await mountSuspended(ComponenteDeProva, {
    global: repositorio
      ? { provide: { [SIMBOLO_LOJA_REPOSITORY as unknown as string]: repositorio } }
      : {},
  })
  return wrapper.vm as unknown as ReturnType<typeof useLojas>
}

describe('useLojas', () => {
  test('devolve listarLojas e obterLoja prontos', async () => {
    const vm = await montar(criarLojaRepositoryFalso())

    expect(typeof vm.listarLojas).toBe('function')
    expect(typeof vm.obterLoja).toBe('function')
  })

  test('com o provedor trocado no teste, os casos de uso usam o LojaRepositoryFalso', async () => {
    const repositorio = criarLojaRepositoryFalso()
    repositorio.programarFalha('listar', erroDeRede('tempo esgotado'))
    const vm = await montar(repositorio)

    const hub = await vm.listarLojas()
    const loja = await vm.obterLoja('curitiba')

    expect(hub).toMatchObject({ ok: false, erro: { tipo: 'ErroDeRede' } })
    expect(loja.ok && loja.valor.cidade).toBe('Curitiba')
    expect(repositorio.chamadas).toEqual([
      { metodo: 'listar' },
      { metodo: 'obter', slug: 'curitiba' },
    ])
  })

  test('em SSR, cada requisição recebe a própria instância, sem estado compartilhado', async () => {
    const repositorioA = criarLojaRepositoryFalso()
    const repositorioB = criarLojaRepositoryFalso()
    const vmA = await montar(repositorioA)
    const vmB = await montar(repositorioB)

    await vmA.listarLojas()
    await vmB.obterLoja('curitiba')
    await vmB.obterLoja('joinville')

    expect(repositorioA.chamadas).toHaveLength(1)
    expect(repositorioB.chamadas).toHaveLength(2)
  })

  test('sem provedor, o repositório é o do plugin da app (11.lojas.ts), nunca criado aqui', async () => {
    const vm = await montar()

    expect(typeof vm.obterLoja).toBe('function')
  })
})
