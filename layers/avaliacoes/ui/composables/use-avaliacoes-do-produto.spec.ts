import { mountSuspended } from '@nuxt/test-utils/runtime'
import { clearNuxtData } from '#imports'
import { flushPromises } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarAvaliacoesGatewayFalso } from '../../application/__falsos__/avaliacoes-gateway-falso'
import { umResumo } from '../../domain/__fabricas__/avaliacao'
import { SIMBOLO_AVALIACOES_GATEWAY } from './use-avaliacoes'
import { useAvaliacoesDoProduto } from './use-avaliacoes-do-produto'

// T-0710 · REQ-07-05, REQ-07-07, REQ-07-10: `useAvaliacoesDoProduto` busca o resumo e a página 1,
// e acumula as fatias do "Ver mais".

type Vm = {
  [K in keyof ReturnType<typeof useAvaliacoesDoProduto>]: ReturnType<
    typeof useAvaliacoesDoProduto
  >[K] extends { value: infer V }
    ? V
    : ReturnType<typeof useAvaliacoesDoProduto>[K]
}

async function montar(gateway: ReturnType<typeof criarAvaliacoesGatewayFalso>, id = '3084') {
  const ComponenteDeProva = defineComponent({
    setup() {
      return useAvaliacoesDoProduto(id)
    },
    template: '<p>{{ estado }}</p>',
  })
  const wrapper = await mountSuspended(ComponenteDeProva, {
    global: { provide: { [SIMBOLO_AVALIACOES_GATEWAY as unknown as string]: gateway } },
  })
  montados.push(wrapper)
  await flushPromises()
  return wrapper.vm as unknown as Vm
}

function chamadasDeLista(gateway: ReturnType<typeof criarAvaliacoesGatewayFalso>) {
  return gateway.chamadas.filter((c) => c.metodo === 'doProduto')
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

describe('useAvaliacoesDoProduto', () => {
  test('ao abrir, busca o resumo e a página 1 e expõe resumo, itens (5), restantes (20) e estado', async () => {
    const gateway = criarAvaliacoesGatewayFalso()

    const vm = await montar(gateway)

    expect(vm.estado).toBe('sucesso')
    expect(vm.resumo?.nota?.formatada).toBe('4,9')
    expect(vm.resumo?.destaques).toHaveLength(6)
    expect(vm.itens).toHaveLength(5)
    expect(vm.itens[0]?.id).toBe('3084-7')
    expect(vm.restantes).toBe(20)
    expect(vm.estadoDaLista).toBe('sucesso')
    expect(gateway.chamadas).toEqual(
      expect.arrayContaining([
        { metodo: 'resumoDoProduto', produtoId: '3084' },
        { metodo: 'doProduto', produtoId: '3084', pagina: 1 },
      ]),
    )
  })

  test('verMais() busca a página 2 e acrescenta: 10 itens, 15 restantes', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    const vm = await montar(gateway)

    await vm.verMais()

    expect(vm.itens).toHaveLength(10)
    expect(vm.itens.map((a) => a.id).slice(4, 6)).toEqual(['3084-11', '3084-12'])
    expect(vm.restantes).toBe(15)
    expect(chamadasDeLista(gateway).map((c) => c.metodo === 'doProduto' && c.pagina)).toEqual([
      1, 2,
    ])
  })

  test('com tudo na tela, restantes é 0 e verMais() não chama a porta', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    const vm = await montar(gateway)

    for (let i = 0; i < 4; i++) await vm.verMais()
    await vm.verMais()

    expect(vm.itens).toHaveLength(25)
    expect(vm.restantes).toBe(0)
    expect(chamadasDeLista(gateway)).toHaveLength(5)
  })

  test('verMais() não dispara outra chamada enquanto a anterior não volta', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    const vm = await montar(gateway)
    gateway.segurar()

    const primeira = vm.verMais()
    const segunda = vm.verMais()
    expect(vm.carregandoMais).toBe(true)
    gateway.soltar()
    await Promise.all([primeira, segunda])

    expect(chamadasDeLista(gateway)).toHaveLength(2)
    expect(vm.itens).toHaveLength(10)
    expect(vm.carregandoMais).toBe(false)
  })

  test('erro no resumo põe estado em erro', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    gateway.programarFalha('resumoDoProduto', erroDeRede('a API respondeu 500'))

    const vm = await montar(gateway)

    expect(vm.estado).toBe('erro')
    expect(vm.erro?.tipo).toBe('ErroDeRede')
  })

  test('erro no verMais() mantém os itens e expõe erroAoCarregarMais', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    const vm = await montar(gateway)
    gateway.programarFalha('doProduto', erroDeRede('a API respondeu 500'))

    await vm.verMais()

    expect(vm.itens).toHaveLength(5)
    expect(vm.restantes).toBe(20)
    expect(vm.erroAoCarregarMais?.tipo).toBe('ErroDeRede')
    expect(vm.estado).toBe('sucesso')
  })

  test('tentarDeNovo() refaz a última chamada que falhou: o "Ver mais"', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    const vm = await montar(gateway)
    gateway.programarFalha('doProduto', erroDeRede('a API respondeu 500'))
    await vm.verMais()

    await vm.tentarDeNovo()

    expect(vm.itens).toHaveLength(10)
    expect(vm.erroAoCarregarMais).toBeUndefined()
    expect(chamadasDeLista(gateway).map((c) => c.metodo === 'doProduto' && c.pagina)).toEqual([
      1, 2, 2,
    ])
  })

  test('tentarDeNovo() refaz o resumo que falhou', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    gateway.programarFalha('resumoDoProduto', erroDeRede('a API respondeu 500'))
    const vm = await montar(gateway)

    await vm.tentarDeNovo()
    await flushPromises()

    expect(vm.estado).toBe('sucesso')
    expect(gateway.chamadas.filter((c) => c.metodo === 'resumoDoProduto')).toHaveLength(2)
  })

  test('tentarDeNovo() refaz a página 1 que falhou', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    gateway.programarFalha('doProduto', erroDeRede('a API respondeu 500'))
    const vm = await montar(gateway)
    expect(vm.estadoDaLista).toBe('erro')
    expect(vm.erroDaLista?.tipo).toBe('ErroDeRede')

    await vm.tentarDeNovo()
    await flushPromises()

    expect(vm.estadoDaLista).toBe('sucesso')
    expect(vm.itens).toHaveLength(5)
  })

  test('produto sem avaliações fica em "vazio"; com 6 ou menos, a lista fica em "vazio"', async () => {
    const semNenhuma = criarAvaliacoesGatewayFalso()
    semNenhuma.programarResumoDoProduto(umResumo({ total: 0, destaques: [] }))
    semNenhuma.programarLista([], 0)
    const poucas = criarAvaliacoesGatewayFalso()
    poucas.programarResumoDoProduto(umResumo({ total: 6 }))
    poucas.programarLista([], 6)

    const vmSemNenhuma = await montar(semNenhuma, 'sem-nenhuma')
    const vmPoucas = await montar(poucas, 'poucas')

    expect(vmSemNenhuma.estado).toBe('vazio')
    expect(vmPoucas.estado).toBe('sucesso')
    expect(vmPoucas.estadoDaLista).toBe('vazio')
    expect(vmPoucas.restantes).toBe(0)
  })

  test('a chave do useAsyncData leva o código do produto (sem avaliações trocadas entre produtos)', async () => {
    const gateway = criarAvaliacoesGatewayFalso()

    await montar(gateway, '3084')
    gateway.programarResumoDoProduto(umResumo({ nota: 4.7, total: 12 }))
    const outro = await montar(gateway, '3016')

    expect(outro.resumo?.total).toBe(12)
    expect(gateway.chamadas.filter((c) => c.metodo === 'resumoDoProduto')).toEqual([
      { metodo: 'resumoDoProduto', produtoId: '3084' },
      { metodo: 'resumoDoProduto', produtoId: '3016' },
    ])
  })
})
