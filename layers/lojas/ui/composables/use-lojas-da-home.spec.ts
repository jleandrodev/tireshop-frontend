import { mountSuspended } from '@nuxt/test-utils/runtime'
import { clearNuxtData } from '#imports'
import { flushPromises } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { afterEach, describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarLojaRepositoryFalso } from '../../application/__falsos__/loja-repository-falso'
import { umHubDeLojas } from '../../domain/__fabricas__/loja'
import { SIMBOLO_LOJA_REPOSITORY } from './use-lojas'
import { useLojasDaHome } from './use-lojas-da-home'

// T-0911 · REQ-09-06, REQ-09-16: as lojas da Home em chamada própria (`listarLojas`).

async function montar(repositorio: ReturnType<typeof criarLojaRepositoryFalso>) {
  const Prova = defineComponent({ setup: () => useLojasDaHome(), template: '<p>{{ estado }}</p>' })
  const wrapper = await mountSuspended(Prova, {
    global: { provide: { [SIMBOLO_LOJA_REPOSITORY as unknown as string]: repositorio } },
  })
  montados.push(wrapper)
  await flushPromises()
  return wrapper.vm as unknown as { lojas: { slug: string }[]; estado: string }
}

// O `useAsyncData` guarda o dado pela chave enquanto houver componente montado com ela: cada
// teste desmonta o que montou e limpa o cache (mesmo padrão de use-resumo-da-loja.spec.ts).
const montados: Array<{ unmount: () => void }> = []

afterEach(() => {
  for (const montado of montados.splice(0)) montado.unmount()
  clearNuxtData()
})

describe('useLojasDaHome', () => {
  test('chama listarLojas e devolve as 5 lojas na ordem do hub, em "sucesso"', async () => {
    const repositorio = criarLojaRepositoryFalso()

    const vm = await montar(repositorio)

    expect(vm.estado).toBe('sucesso')
    expect(vm.lojas.map((loja) => loja.slug)).toEqual([
      'novo-hamburgo',
      'joinville',
      'curitiba',
      'sao-paulo',
      'ribeirao-preto',
    ])
    expect(repositorio.chamadas).toEqual([{ metodo: 'listar' }])
  })

  test('hub sem lojas fica em "vazio"', async () => {
    const repositorio = criarLojaRepositoryFalso()
    repositorio.programarHub(umHubDeLojas({ lojas: [] }))

    expect((await montar(repositorio)).estado).toBe('vazio')
  })

  test('falha da porta fica em "erro", sem lançar', async () => {
    const repositorio = criarLojaRepositoryFalso()
    repositorio.programarFalha('listar', erroDeRede('a API respondeu 500'))

    expect((await montar(repositorio)).estado).toBe('erro')
  })
})
