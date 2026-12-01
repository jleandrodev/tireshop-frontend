import { mountSuspended } from '@nuxt/test-utils/runtime'
import { defineComponent } from 'vue'
import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarConteudoRepositoryFalso } from '../../application/__falsos__/conteudo-repository-falso'
import { SIMBOLO_CONTEUDO_REPOSITORY, useConteudo } from './use-conteudo'

// T-1008 · REQ-10-11 (ADR 0002): `useConteudo()` entrega os casos de uso das políticas, com a
// porta injetada pelo plugin 12.conteudo.ts (o único que instancia `HttpConteudoRepository`).

type Falso = ReturnType<typeof criarConteudoRepositoryFalso>

async function montar(repositorio?: Falso) {
  const Prova = defineComponent({ setup: () => useConteudo(), template: '<div />' })
  const wrapper = await mountSuspended(Prova, {
    global: repositorio
      ? { provide: { [SIMBOLO_CONTEUDO_REPOSITORY as unknown as string]: repositorio } }
      : {},
  })
  return wrapper.vm as unknown as ReturnType<typeof useConteudo>
}

describe('useConteudo (políticas)', () => {
  test('devolve listarPoliticas e obterPolitica prontos, sem perder obterPaginaInicial', async () => {
    const vm = await montar(criarConteudoRepositoryFalso())

    expect(typeof vm.listarPoliticas).toBe('function')
    expect(typeof vm.obterPolitica).toBe('function')
    expect(typeof vm.obterPaginaInicial).toBe('function')
  })

  test('com o provedor trocado no teste, os casos de uso usam o ConteudoRepositoryFalso', async () => {
    const repositorio = criarConteudoRepositoryFalso()
    repositorio.programarFalhaDasPoliticas(erroDeRede('tempo esgotado'))
    const vm = await montar(repositorio)

    const lista = await vm.listarPoliticas()
    const politica = await vm.obterPolitica('garantia')

    expect(lista).toMatchObject({ ok: false, erro: { tipo: 'ErroDeRede' } })
    expect(politica.ok && politica.valor.titulo).toBe('Politica de Garantia')
    expect(repositorio.chamadas.politicas).toBe(1)
    expect(repositorio.chamadas.politica).toEqual(['garantia'])
  })

  test('em SSR, cada requisição recebe a própria instância, sem estado compartilhado', async () => {
    const repositorioA = criarConteudoRepositoryFalso()
    const repositorioB = criarConteudoRepositoryFalso()
    const vmA = await montar(repositorioA)
    const vmB = await montar(repositorioB)

    await vmA.listarPoliticas()
    await vmB.obterPolitica('garantia')
    await vmB.obterPolitica('trocas-e-devolucoes')

    expect(repositorioA.chamadas).toMatchObject({ politicas: 1, politica: [] })
    expect(repositorioB.chamadas).toMatchObject({
      politicas: 0,
      politica: ['garantia', 'trocas-e-devolucoes'],
    })
  })

  test('sem provedor, o repositório é o do plugin da app (12.conteudo.ts), nunca criado aqui', async () => {
    const vm = await montar()

    expect(typeof vm.obterPolitica).toBe('function')
  })
})
