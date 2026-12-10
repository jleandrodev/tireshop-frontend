import { mountSuspended } from '@nuxt/test-utils/runtime'
import { clearNuxtData } from '#imports'
import { flushPromises } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { afterEach, describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarProdutoRepositoryFalso } from '../../application/__falsos__/produto-repository-falso'
import { umProdutoResumo } from '../../domain/__fabricas__/produto'
import type { ListaDeProdutos } from '../../domain/portas'
import { SIMBOLO_CATEGORIA_REPOSITORY, SIMBOLO_PRODUTO_REPOSITORY } from './use-catalogo'
import { useVitrines } from './use-vitrines'

// T-2107 · REQ-21-07: as vitrines da landing page, uma chamada por categoria, só no navegador.

type Falso = ReturnType<typeof criarProdutoRepositoryFalso>

function umaLista(quantos = 8): ListaDeProdutos {
  return {
    itens: Array.from({ length: quantos }, (_, i) => umProdutoResumo({ id: String(3084 + i) })),
    paginacao: { pagina: 1, porPagina: 8, total: quantos, totalPaginas: 1 },
    facetas: [],
    ordenacoes: [],
  }
}

const montados: Array<{ unmount: () => void }> = []

afterEach(() => {
  for (const montado of montados.splice(0)) montado.unmount()
  clearNuxtData()
})

async function montar(repositorio: Falso, categorias: readonly string[]) {
  const Prova = defineComponent({
    setup: () => useVitrines('prova', () => categorias),
    template: '<p>{{ vitrines }}</p>',
  })
  const wrapper = await mountSuspended(Prova, {
    global: {
      provide: {
        [SIMBOLO_PRODUTO_REPOSITORY as unknown as string]: repositorio,
        [SIMBOLO_CATEGORIA_REPOSITORY as unknown as string]: { obter: async () => undefined },
      },
    },
  })
  montados.push(wrapper)
  await flushPromises()
  return wrapper.vm as unknown as ReturnType<typeof useVitrines>
}

describe('useVitrines', () => {
  test('uma chamada por categoria; cada vitrine em "sucesso" com os seus produtos', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista())

    const vm = await montar(repositorio, ['carros-aro-17', 'suv'])

    expect(repositorio.chamadas.map((criterio) => criterio.categoria)).toEqual([
      'carros-aro-17',
      'suv',
    ])
    expect(vm.daCategoria('carros-aro-17').estado).toBe('sucesso')
    expect(vm.daCategoria('suv').itens).toHaveLength(8)
  })

  test('sem produtos, "vazio"; com falha, "erro", e tentarDeNovo() busca outra vez', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista(0))
    expect((await montar(repositorio, ['vazia'])).daCategoria('vazia').estado).toBe('vazio')
    for (const montado of montados.splice(0)) montado.unmount()
    clearNuxtData()

    repositorio.programarFalha(erroDeRede('500'))
    const vm = await montar(repositorio, ['carros-aro-17'])
    expect(vm.daCategoria('carros-aro-17').estado).toBe('erro')

    repositorio.programarSucesso(umaLista())
    await vm.tentarDeNovo()
    await flushPromises()
    expect(vm.daCategoria('carros-aro-17').estado).toBe('sucesso')
  })
})
