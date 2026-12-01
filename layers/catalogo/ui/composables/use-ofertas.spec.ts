import { mountSuspended } from '@nuxt/test-utils/runtime'
import { clearNuxtData } from '#imports'
import { flushPromises } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { afterEach, describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarProdutoRepositoryFalso } from '../../application/__falsos__/produto-repository-falso'
import { umProdutoResumo } from '../../domain/__fabricas__/produto'
import type { ListaDeProdutos } from '../../domain/portas'
import {
  SIMBOLO_CATEGORIA_REPOSITORY,
  SIMBOLO_PRODUTO_REPOSITORY,
  useCatalogo,
} from './use-catalogo'
import { useOfertas } from './use-ofertas'

// T-0906 · REQ-09-04, REQ-09-16: as ofertas da semana numa chamada própria, só no navegador, com
// "Tentar de novo".

type Falso = ReturnType<typeof criarProdutoRepositoryFalso>

function umaVitrine(quantos = 8): ListaDeProdutos {
  return {
    itens: Array.from({ length: quantos }, (_, i) => umProdutoResumo({ id: String(3084 + i) })),
    paginacao: { pagina: 1, porPagina: 8, total: quantos, totalPaginas: 1 },
    facetas: [],
    ordenacoes: [],
  }
}

function provedores(repositorio: Falso) {
  return {
    provide: {
      [SIMBOLO_PRODUTO_REPOSITORY as unknown as string]: repositorio,
      [SIMBOLO_CATEGORIA_REPOSITORY as unknown as string]: { obter: async () => undefined },
    },
  }
}

async function montar(repositorio: Falso) {
  const Prova = defineComponent({ setup: () => useOfertas(), template: '<p>{{ estado }}</p>' })
  const wrapper = await mountSuspended(Prova, { global: provedores(repositorio) })
  montados.push(wrapper)
  await flushPromises()
  return wrapper.vm as unknown as {
    itens: ReturnType<typeof useOfertas>['itens']['value']
    estado: string
    tentarDeNovo: () => Promise<void>
  }
}

// O `useAsyncData` guarda o dado pela chave enquanto houver componente montado com ela: cada
// teste desmonta o que montou e limpa o cache (mesmo padrão de use-resumo-da-loja.spec.ts).
const montados: Array<{ unmount: () => void }> = []

afterEach(() => {
  for (const montado of montados.splice(0)) montado.unmount()
  clearNuxtData()
})

describe('useCatalogo', () => {
  test('passa a devolver listarOfertas, pela mesma porta de produtos', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaVitrine())
    const Prova = defineComponent({ setup: () => useCatalogo(), template: '<div />' })
    const wrapper = await mountSuspended(Prova, { global: provedores(repositorio) })
    montados.push(wrapper)
    const vm = wrapper.vm as unknown as ReturnType<typeof useCatalogo>

    const resultado = await vm.listarOfertas()

    expect(resultado.ok && resultado.valor).toHaveLength(8)
    expect(repositorio.chamadas[0]?.vitrine).toBe('ofertas')
  })
})

describe('useOfertas', () => {
  test('busca em chamada própria e expõe os itens, em "sucesso"', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaVitrine())

    const vm = await montar(repositorio)

    expect(vm.estado).toBe('sucesso')
    expect(vm.itens.map((produto) => produto.id)[0]).toBe('3084')
    expect(repositorio.chamadas).toHaveLength(1)
  })

  test('sem produtos, o estado é "vazio"', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaVitrine(0))

    expect((await montar(repositorio)).estado).toBe('vazio')
  })

  test('falha da porta fica em "erro"; tentarDeNovo() busca de novo e mostra os produtos', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarFalha(erroDeRede('a API respondeu 500'))

    const vm = await montar(repositorio)
    expect(vm.estado).toBe('erro')

    repositorio.programarSucesso(umaVitrine())
    await vm.tentarDeNovo()
    await flushPromises()

    expect(vm.estado).toBe('sucesso')
    expect(repositorio.chamadas).toHaveLength(2)
  })
})
