import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarProdutoRepositoryFalso } from '../../application/__falsos__/produto-repository-falso'
import { umProdutoResumo } from '../../domain/__fabricas__/produto'
import { SIMBOLO_CATEGORIA_REPOSITORY, SIMBOLO_PRODUTO_REPOSITORY } from './use-catalogo'
import type { ProdutoResumo } from '../../domain/produto-resumo'
import { useRelacionados, type EstadoDosRelacionados } from './use-relacionados'

// T-0427 · REQ-04-17: os relacionados numa chamada própria, que nunca derruba a página.

async function montar(repositorio: ReturnType<typeof criarProdutoRepositoryFalso>, id: string) {
  const ComponenteDeProva = defineComponent({
    setup() {
      return useRelacionados(id)
    },
    template: '<p>{{ estado }}</p>',
  })
  const wrapper = await mountSuspended(ComponenteDeProva, {
    global: {
      provide: {
        [SIMBOLO_PRODUTO_REPOSITORY as unknown as string]: repositorio,
        [SIMBOLO_CATEGORIA_REPOSITORY as unknown as string]: { obter: async () => undefined },
      },
    },
  })
  await flushPromises()
  return wrapper.vm as unknown as {
    produtos: readonly ProdutoResumo[]
    estado: EstadoDosRelacionados
  }
}

describe('useRelacionados', () => {
  test('chama listarRelacionados e devolve até 4, em "sucesso"', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarRelacionados(
      ['2715', '2716', '3817', '3162', '9'].map((id) => umProdutoResumo({ id })),
    )

    const vm = await montar(repositorio, 'rel-1')

    expect(vm.estado).toBe('sucesso')
    expect(vm.produtos.map((p) => p.id)).toEqual(['2715', '2716', '3817', '3162'])
    expect(repositorio.chamadasDeRelacionados).toEqual(['rel-1'])
  })

  test('lista vazia fica em "vazio"', async () => {
    const vm = await montar(criarProdutoRepositoryFalso(), 'rel-2')

    expect(vm.estado).toBe('vazio')
    expect(vm.produtos).toEqual([])
  })

  test('falha da porta fica em "erro", sem lançar', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarFalhaDeRelacionados(erroDeRede('a API respondeu 500'))

    const vm = await montar(repositorio, 'rel-3')

    expect(vm.estado).toBe('erro')
  })
})
