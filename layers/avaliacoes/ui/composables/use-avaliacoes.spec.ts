import { mountSuspended } from '@nuxt/test-utils/runtime'
import { defineComponent } from 'vue'
import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarAvaliacoesGatewayFalso } from '../../application/__falsos__/avaliacoes-gateway-falso'
import { SIMBOLO_AVALIACOES_GATEWAY, useAvaliacoes } from './use-avaliacoes'

// T-0710 · REQ-07-07 (ADR 0002): `useAvaliacoes()` devolve os três casos de uso, com a porta
// injetada.

async function montar(gateway?: ReturnType<typeof criarAvaliacoesGatewayFalso>) {
  const ComponenteDeProva = defineComponent({
    setup() {
      return useAvaliacoes()
    },
    template: '<div />',
  })
  const wrapper = await mountSuspended(ComponenteDeProva, {
    global: gateway
      ? { provide: { [SIMBOLO_AVALIACOES_GATEWAY as unknown as string]: gateway } }
      : {},
  })
  return wrapper.vm as unknown as ReturnType<typeof useAvaliacoes>
}

describe('useAvaliacoes', () => {
  test('devolve os três casos de uso prontos, repassando à porta injetada', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    const vm = await montar(gateway)

    const loja = await vm.obterResumoDaLoja()
    const produto = await vm.obterResumoDoProduto('3084')
    const lista = await vm.listarAvaliacoesDoProduto('3084', 2)

    expect(loja.ok && loja.valor.total).toBe(12400)
    expect(produto.ok && produto.valor.total).toBe(31)
    expect(lista.ok && lista.valor.itens[0]?.id).toBe('3084-12')
    expect(gateway.chamadas).toEqual([
      { metodo: 'resumoDaLoja' },
      { metodo: 'resumoDoProduto', produtoId: '3084' },
      { metodo: 'doProduto', produtoId: '3084', pagina: 2 },
    ])
  })

  test('com o provedor trocado no teste, usa o falso programado', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    gateway.programarFalha('resumoDaLoja', erroDeRede('tempo esgotado'))
    const vm = await montar(gateway)

    const resultado = await vm.obterResumoDaLoja()

    expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeRede' } })
  })

  test('sem provedor, o gateway é o do plugin da app (15.avaliacoes.ts), nunca criado aqui', async () => {
    const vm = await montar()

    expect(typeof vm.obterResumoDaLoja).toBe('function')
  })
})
