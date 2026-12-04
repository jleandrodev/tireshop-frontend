import { mountSuspended } from '@nuxt/test-utils/runtime'
import { defineComponent } from 'vue'
import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarFreteGatewayFalso } from '../../application/__falsos__/frete-gateway-falso'
import { SIMBOLO_FRETE_GATEWAY, useEntrega } from './use-entrega'

// T-0416 · REQ-04-09 (ADR 0002, ADR 0007): `useEntrega()` usa o `FreteGateway` injetado.

const ENTRADA = {
  cep: '80010000',
  itens: [{ produtoId: '3084', quantidade: 4 }],
  tipo: 'endereco' as const,
}

function montar(gateway: ReturnType<typeof criarFreteGatewayFalso>) {
  const ComponenteDeProva = defineComponent({
    setup() {
      return useEntrega()
    },
    template: '<div />',
  })
  return mountSuspended(ComponenteDeProva, {
    global: { provide: { [SIMBOLO_FRETE_GATEWAY as unknown as string]: gateway } },
  })
}

describe('useEntrega (composable)', () => {
  test('devolve simularFrete, repassando à porta injetada', async () => {
    const gateway = criarFreteGatewayFalso()
    const wrapper = await montar(gateway)
    const vm = wrapper.vm as unknown as ReturnType<typeof useEntrega>

    const resultado = await vm.simularFrete(ENTRADA)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.resumo()).toBe('Chega em 2 a 4 dias úteis · Frete grátis')
    expect(gateway.chamadas).toHaveLength(1)
  })

  test('com o provedor trocado no teste, o caso de uso usa o falso programado', async () => {
    const gateway = criarFreteGatewayFalso()
    gateway.programarFalha(erroDeRede('tempo esgotado'))
    const wrapper = await montar(gateway)
    const vm = wrapper.vm as unknown as ReturnType<typeof useEntrega>

    const resultado = await vm.simularFrete(ENTRADA)

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })

  test('em SSR, cada requisição recebe a própria instância, sem estado compartilhado', async () => {
    const gatewayA = criarFreteGatewayFalso()
    const gatewayB = criarFreteGatewayFalso()
    const vmA = (await montar(gatewayA)).vm as unknown as ReturnType<typeof useEntrega>
    const vmB = (await montar(gatewayB)).vm as unknown as ReturnType<typeof useEntrega>

    await vmA.simularFrete(ENTRADA)
    await vmB.simularFrete(ENTRADA)
    await vmB.simularFrete(ENTRADA)

    expect(gatewayA.chamadas).toHaveLength(1)
    expect(gatewayB.chamadas).toHaveLength(2)
  })
})
