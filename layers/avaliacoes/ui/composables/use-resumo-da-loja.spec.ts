import { mountSuspended } from '@nuxt/test-utils/runtime'
import { clearNuxtData } from '#imports'
import { flushPromises } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarAvaliacoesGatewayFalso } from '../../application/__falsos__/avaliacoes-gateway-falso'
import { umResumo } from '../../domain/__fabricas__/avaliacao'
import { SIMBOLO_AVALIACOES_GATEWAY } from './use-avaliacoes'
import { useResumoDaLoja } from './use-resumo-da-loja'

// T-0710 · REQ-07-02, REQ-07-07: o resumo da loja para as páginas que usam a faixa.

async function montar(gateway: ReturnType<typeof criarAvaliacoesGatewayFalso>) {
  const ComponenteDeProva = defineComponent({
    setup() {
      return useResumoDaLoja()
    },
    template: '<p>{{ estado }}</p>',
  })
  const wrapper = await mountSuspended(ComponenteDeProva, {
    global: { provide: { [SIMBOLO_AVALIACOES_GATEWAY as unknown as string]: gateway } },
  })
  montados.push(wrapper)
  await flushPromises()
  return wrapper.vm as unknown as {
    resumo: ReturnType<typeof umResumo> | undefined
    estado: string
  }
}

// O `useAsyncData` guarda o dado pela chave enquanto houver componente montado com ela: cada
// teste desmonta o que montou e limpa o cache, para não herdar o resultado do anterior.
const montados: Array<{ unmount: () => void }> = []

beforeEach(() => {
  clearNuxtData()
})

afterEach(() => {
  for (const montado of montados.splice(0)) montado.unmount()
  clearNuxtData()
})

describe('useResumoDaLoja', () => {
  test('expõe o resumo da loja (4,8, 12.400 avaliações) e o estado "sucesso"', async () => {
    const vm = await montar(criarAvaliacoesGatewayFalso())

    expect(vm.estado).toBe('sucesso')
    expect(vm.resumo?.nota?.formatada).toBe('4,8')
    expect(vm.resumo?.total).toBe(12400)
  })

  test('falha fica em "erro", sem resumo (a faixa some)', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    gateway.programarFalha('resumoDaLoja', erroDeRede('a API respondeu 500'))

    const vm = await montar(gateway)

    expect(vm.estado).toBe('erro')
    expect(vm.resumo).toBeUndefined()
  })

  test('loja sem avaliações fica em "vazio"', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    gateway.programarResumoDaLoja(umResumo({ total: 0, destaques: [] }))

    const vm = await montar(gateway)

    expect(vm.estado).toBe('vazio')
  })
})
