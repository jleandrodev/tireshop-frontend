import { mountSuspended } from '@nuxt/test-utils/runtime'
import { clearNuxtData } from '#imports'
import { defineComponent } from 'vue'
import { afterEach, describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarConteudoRepositoryFalso } from '../../application/__falsos__/conteudo-repository-falso'
import { SIMBOLO_CONTEUDO_REPOSITORY, useConteudo } from './use-conteudo'
import { usePaginaInicial } from './use-pagina-inicial'

// T-0906 · REQ-09-16: os casos de uso da Home chegam por injeção (app/plugins/12.conteudo.ts), e
// os blocos editoriais vêm de um `useAsyncData` próprio. A independência entre este bloco e as
// ofertas (outro contexto) é provada no nível da composição: tests/nuxt/home-blocos.spec.ts.

type Falso = ReturnType<typeof criarConteudoRepositoryFalso>

function provedor(repositorio?: Falso) {
  return repositorio
    ? { provide: { [SIMBOLO_CONTEUDO_REPOSITORY as unknown as string]: repositorio } }
    : {}
}

async function montarConteudo(repositorio?: Falso) {
  const Prova = defineComponent({ setup: () => useConteudo(), template: '<div />' })
  const wrapper = await mountSuspended(Prova, { global: provedor(repositorio) })
  montados.push(wrapper)
  return wrapper.vm as unknown as ReturnType<typeof useConteudo>
}

async function montarPagina(repositorio: Falso) {
  const Prova = defineComponent({
    async setup() {
      const pagina = usePaginaInicial()
      await pagina.pronto
      return pagina
    },
    template: '<p>{{ estado }}</p>',
  })
  const wrapper = await mountSuspended(Prova, { global: provedor(repositorio) })
  montados.push(wrapper)
  return wrapper.vm as unknown as {
    pagina: ReturnType<typeof usePaginaInicial>['pagina']['value']
    estado: string
  }
}

// O `useAsyncData` guarda o dado pela chave enquanto houver componente montado com ela: cada
// teste desmonta o que montou e limpa o cache (mesmo padrão de use-resumo-da-loja.spec.ts).
const montados: Array<{ unmount: () => void }> = []

afterEach(() => {
  for (const montado of montados.splice(0)) montado.unmount()
  clearNuxtData()
})

describe('useConteudo', () => {
  test('passa a devolver obterPaginaInicial, com a porta injetada', async () => {
    const repositorio = criarConteudoRepositoryFalso()
    const vm = await montarConteudo(repositorio)

    const resultado = await vm.obterPaginaInicial()

    expect(resultado.ok).toBe(true)
    expect(repositorio.chamadas.total).toBe(1)
  })

  test('sem provedor, o repositório é o do plugin da app (12.conteudo.ts), nunca criado aqui', async () => {
    const vm = await montarConteudo()

    expect(typeof vm.obterPaginaInicial).toBe('function')
  })
})

describe('usePaginaInicial', () => {
  test('busca com useAsyncData e expõe pagina e estado "sucesso"', async () => {
    const repositorio = criarConteudoRepositoryFalso()

    const vm = await montarPagina(repositorio)

    expect(vm.estado).toBe('sucesso')
    expect(vm.pagina?.banners).toHaveLength(3)
    expect(vm.pagina?.textoApoio.titulo).toBe(
      'Loja de pneus TireShop: referência em confiança e variedade desde 2001',
    )
    expect(repositorio.chamadas.total).toBe(1)
  })

  test('com o provedor trocado no teste, a falha da porta vira estado "erro", sem lançar', async () => {
    const repositorio = criarConteudoRepositoryFalso()
    repositorio.programarFalha(erroDeRede('tempo esgotado'))

    const vm = await montarPagina(repositorio)

    expect(vm.estado).toBe('erro')
    expect(vm.pagina).toBeNull()
  })
})
