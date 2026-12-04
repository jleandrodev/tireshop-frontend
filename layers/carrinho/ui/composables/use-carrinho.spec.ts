import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent } from 'vue'
import { describe, expect, test } from 'vitest'
import { criarMedidorFalso, Dinheiro, SIMBOLO_MEDIDOR, type Medidor } from '#layers/shared'
import { criarCarrinhoRepositoryFalso } from '../../application/__falsos__/carrinho-repository-falso'
import { Carrinho } from '../../domain/carrinho'
import { umProdutoDeCarrinho } from '../../domain/__fabricas__/carrinho'
import type { CarrinhoRepository } from '../../domain/portas'
import { SIMBOLO_CARRINHO_REPOSITORY, useCarrinho } from './use-carrinho'

// T-0608 · REQ-06-08, REQ-06-12: `useCarrinho` liga a store aos casos de uso com o repositório
// injetado (no app, pelo plugin 13.carrinho.ts; aqui, pelo falso).

function reais(centavos: number): Dinheiro {
  const resultado = Dinheiro.deCentavos(centavos)
  if (!resultado.ok) throw new Error('dinheiro de prova inválido')
  return resultado.valor
}

const produto = umProdutoDeCarrinho({
  nome: 'Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V',
})

function carrinhoCom(quantidade: number): Carrinho {
  return Carrinho.de([{ produto, quantidade }], {
    aVista: reais(50255 * quantidade),
    parcelado: {
      total: reais(52900 * quantidade),
      parcelas: 12,
      valorParcela: reais(Math.round((52900 * quantidade) / 12)),
    },
    quantidade,
  })
}

type Api = ReturnType<typeof useCarrinho>

async function montar(repositorio: CarrinhoRepository, medidor?: Medidor): Promise<Api> {
  const ComponenteDeProva = defineComponent({
    setup() {
      return { api: useCarrinho() }
    },
    template: '<div />',
  })
  const wrapper = await mountSuspended(ComponenteDeProva, {
    global: {
      // Pinia nova a cada montagem: o app de teste do Nuxt é um só para o arquivo inteiro, e a
      // store dele vazaria de um teste para o outro.
      plugins: [createPinia()],
      provide: {
        [SIMBOLO_CARRINHO_REPOSITORY as unknown as string]: repositorio,
        ...(medidor ? { [SIMBOLO_MEDIDOR as unknown as string]: medidor } : {}),
      },
    },
  })
  return (wrapper.vm as unknown as { api: Api }).api
}

describe('useCarrinho', () => {
  test('comprar(produto) adiciona uma unidade, abre o minicart e avisa "Adicionado: {nome}"', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()
    repositorio.programarSucesso(Carrinho.vazio())
    const api = await montar(repositorio)
    repositorio.programarSucesso(carrinhoCom(1))

    await api.comprar(produto)

    expect(repositorio.chamadas).toContainEqual({
      metodo: 'adicionar',
      produtoId: '3084',
      quantidade: 1,
    })
    expect(api.aberto.value).toBe(true)
    expect(api.aviso.value).toBe('Adicionado: Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V')
  })

  test('comprar(produto, 4) adiciona 4', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()
    repositorio.programarSucesso(Carrinho.vazio())
    const api = await montar(repositorio)

    await api.comprar(produto, 4)

    expect(repositorio.chamadas).toContainEqual({
      metodo: 'adicionar',
      produtoId: '3084',
      quantidade: 4,
    })
  })

  test('comprar de produto sem estoque não avisa "Adicionado": mostra o erro', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()
    repositorio.programarSucesso(Carrinho.vazio())
    const api = await montar(repositorio)

    await api.comprar(umProdutoDeCarrinho({ disponibilidade: 'sem_estoque' }))

    expect(api.aviso.value).toBe('')
    expect(api.erro.value).toBe('Este pneu está sem estoque.')
    expect(repositorio.chamadas.some((c) => c.metodo === 'adicionar')).toBe(false)
  })

  test('abrir() pelo cabeçalho abre o minicart com o aviso vazio', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()
    repositorio.programarSucesso(Carrinho.vazio())
    const api = await montar(repositorio)

    api.abrir()

    expect(api.aberto.value).toBe(true)
    expect(api.aviso.value).toBe('')
  })

  test('remover(id) avisa "Pneu removido do carrinho."', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()
    repositorio.programarSucesso(carrinhoCom(1))
    const api = await montar(repositorio)
    await api.carregar()
    repositorio.programarSucesso(Carrinho.vazio())

    await api.remover('3084')

    expect(api.aviso.value).toBe('Pneu removido do carrinho.')
    expect(api.carrinho.value.estaVazio()).toBe(true)
  })

  test('quantidade é a soma, reativa, e rotuloDoBotao segue a contagem', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()
    repositorio.programarSucesso(Carrinho.vazio())
    const api = await montar(repositorio)
    await api.carregar()
    expect(api.rotuloDoBotao.value).toBe('Carrinho, vazio')

    repositorio.programarSucesso(carrinhoCom(1))
    await api.carregar()
    expect(api.quantidade.value).toBe(1)
    expect(api.rotuloDoBotao.value).toBe('Carrinho, 1 pneu')

    repositorio.programarSucesso(carrinhoCom(2))
    await api.carregar()
    expect(api.quantidade.value).toBe(2)
    expect(api.rotuloDoBotao.value).toBe('Carrinho, 2 pneus')
  })

  test('com o provedor trocado no teste, os casos de uso usam o repositório falso', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()
    repositorio.programarSucesso(carrinhoCom(2))
    const api = await montar(repositorio)

    await api.carregar()

    expect(repositorio.chamadas).toContainEqual({ metodo: 'obter' })
    expect(api.quantidade.value).toBe(2)
  })
})

// T-1710 · REQ-17-03: só o que a API confirmou é medido.
describe('useCarrinho: medição', () => {
  test('comprar, mudar a quantidade, ver o carrinho, pagar e remover', async () => {
    const repositorio = criarCarrinhoRepositoryFalso()
    const medidor = criarMedidorFalso()
    repositorio.programarSucesso(carrinhoCom(1))
    const api = await montar(repositorio, medidor)
    await flushPromises()

    await api.comprar(produto)
    repositorio.programarSucesso(carrinhoCom(3))
    await api.alterar(produto.id, 3)
    api.verCarrinho()
    api.iniciarPagamento()
    repositorio.programarSucesso(Carrinho.vazio())
    await api.remover(produto.id)

    expect(medidor.eventos.map((evento) => evento.nome)).toEqual([
      'add_to_cart',
      'add_to_cart',
      'view_cart',
      'begin_checkout',
      'remove_from_cart',
    ])
    expect(medidor.eventos[1]).toMatchObject({ ecommerce: { items: [{ quantity: 2 }] } })
    expect(medidor.eventos[4]).toMatchObject({ ecommerce: { items: [{ quantity: 3 }] } })
  })
})
