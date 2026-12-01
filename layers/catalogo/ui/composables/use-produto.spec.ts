import { mountSuspended } from '@nuxt/test-utils/runtime'
import { defineComponent } from 'vue'
import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarProdutoRepositoryFalso } from '../../application/__falsos__/produto-repository-falso'
import { umProduto } from '../../domain/__fabricas__/produto'
import type { Produto } from '../../domain/produto'
import { SIMBOLO_CATEGORIA_REPOSITORY, SIMBOLO_PRODUTO_REPOSITORY } from './use-catalogo'
import { useProduto } from './use-produto'

// T-0425 · REQ-04-01, REQ-04-24: `useProduto` busca pelo código e lança 404 quando não acha.

// O erro lançado no `setup` é o que o Nuxt leva à página de erro; aqui ele é capturado no próprio
// componente de prova, para o teste ler o `statusCode`.
function montar(repositorio: ReturnType<typeof criarProdutoRepositoryFalso>, id: string) {
  const ComponenteDeProva = defineComponent({
    async setup() {
      try {
        return { produto: await useProduto(id), erro: null }
      } catch (erro) {
        return { produto: null, erro }
      }
    },
    template: '<p>{{ produto?.nome }}</p>',
  })
  return mountSuspended(ComponenteDeProva, {
    global: {
      provide: {
        [SIMBOLO_PRODUTO_REPOSITORY as unknown as string]: repositorio,
        [SIMBOLO_CATEGORIA_REPOSITORY as unknown as string]: { obter: async () => undefined },
      },
    },
  })
}

describe('useProduto', () => {
  test('devolve o produto pelo código, chamando obterProduto', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    const produto = umProduto({ id: 'up-1' })
    repositorio.programarProduto(produto)

    const wrapper = await montar(repositorio, 'up-1')

    expect((wrapper.vm as unknown as { produto: Produto }).produto).toBe(produto)
    expect(wrapper.text()).toBe(produto.nome)
    expect(repositorio.chamadasDeObter).toEqual(['up-1'])
  })

  test('código inexistente lança o erro 404 (página de não encontrado)', async () => {
    const repositorio = criarProdutoRepositoryFalso()

    const wrapper = await montar(repositorio, 'up-9999')

    expect((wrapper.vm as unknown as { erro: unknown }).erro).toMatchObject({ statusCode: 404 })
  })

  test('falha de rede lança o erro 500 (página de erro)', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarFalhaDeObter(erroDeRede('tempo esgotado'))

    const wrapper = await montar(repositorio, 'up-rede')

    expect((wrapper.vm as unknown as { erro: unknown }).erro).toMatchObject({ statusCode: 500 })
  })
})
