import { mountSuspended } from '@nuxt/test-utils/runtime'
import { clearNuxtData } from '#imports'
import { flushPromises } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { afterEach, describe, expect, test } from 'vitest'
import { erroDeRede } from '~~/layers/shared'
import {
  criarProdutoRepositoryFalso,
  SIMBOLO_CATEGORIA_REPOSITORY,
  SIMBOLO_PRODUTO_REPOSITORY,
  useOfertas,
} from '~~/layers/catalogo'
import {
  criarConteudoRepositoryFalso,
  SIMBOLO_CONTEUDO_REPOSITORY,
  usePaginaInicial,
} from '~~/layers/conteudo'

// T-0906 · REQ-09-16 (ADR 0002): na composição (como a Home faz), cada bloco de outro contexto
// busca o próprio dado — o erro nas ofertas (Catálogo) não muda o estado da página (Conteúdo).
// Fica aqui, e não dentro de uma layer, porque junta dois contextos: só a composição conhece os
// dois (docs/domain/context-map.md).

// O `useAsyncData` guarda o dado pela chave enquanto houver componente montado com ela: cada
// teste desmonta o que montou e limpa o cache (mesmo padrão de use-resumo-da-loja.spec.ts).
const montados: Array<{ unmount: () => void }> = []

afterEach(() => {
  for (const montado of montados.splice(0)) montado.unmount()
  clearNuxtData()
})

describe('blocos da Home', () => {
  test('erro em useOfertas() não muda o estado de usePaginaInicial()', async () => {
    const produtos = criarProdutoRepositoryFalso()
    produtos.programarFalha(erroDeRede('a API respondeu 500'))
    const conteudo = criarConteudoRepositoryFalso()

    const Prova = defineComponent({
      async setup() {
        const pagina = usePaginaInicial()
        const ofertas = useOfertas()
        await pagina.pronto
        return { estadoDaPagina: pagina.estado, estadoDasOfertas: ofertas.estado }
      },
      template: '<p>{{ estadoDaPagina }} {{ estadoDasOfertas }}</p>',
    })
    const wrapper = await mountSuspended(Prova, {
      global: {
        provide: {
          [SIMBOLO_PRODUTO_REPOSITORY as unknown as string]: produtos,
          [SIMBOLO_CATEGORIA_REPOSITORY as unknown as string]: { obter: async () => undefined },
          [SIMBOLO_CONTEUDO_REPOSITORY as unknown as string]: conteudo,
        },
      },
    })
    montados.push(wrapper)
    await flushPromises()

    const vm = wrapper.vm as unknown as { estadoDaPagina: string; estadoDasOfertas: string }
    expect(vm.estadoDasOfertas).toBe('erro')
    expect(vm.estadoDaPagina).toBe('sucesso')
  })
})
