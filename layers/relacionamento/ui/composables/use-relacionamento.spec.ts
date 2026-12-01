import { mountSuspended } from '@nuxt/test-utils/runtime'
import { defineComponent } from 'vue'
import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { criarLeadsGatewayFalso } from '../../application/__falsos__/leads-gateway-falso'
import { SIMBOLO_LEADS_GATEWAY, useRelacionamento } from './use-relacionamento'

// T-0416 · REQ-04-21 (ADR 0002, ADR 0007): `useRelacionamento()` devolve também `pedirAviso`,
// pelo mesmo `LeadsGateway` injetado (app/plugins/16.relacionamento.ts).

const DADOS = { produtoId: '4360', email: 'cliente@exemplo.com.br' }

function montar(gateway: ReturnType<typeof criarLeadsGatewayFalso>) {
  const ComponenteDeProva = defineComponent({
    setup() {
      return useRelacionamento()
    },
    template: '<div />',
  })
  return mountSuspended(ComponenteDeProva, {
    global: { provide: { [SIMBOLO_LEADS_GATEWAY as unknown as string]: gateway } },
  })
}

describe('useRelacionamento (composable)', () => {
  test('devolve pedirAviso, repassando à porta injetada', async () => {
    const gateway = criarLeadsGatewayFalso()
    const vm = (await montar(gateway)).vm as unknown as ReturnType<typeof useRelacionamento>

    const resultado = await vm.pedirAviso(DADOS)

    expect(resultado.ok).toBe(true)
    expect(gateway.chamadasDeAviso).toHaveLength(1)
  })

  test('com o provedor trocado no teste, o caso de uso usa o falso programado', async () => {
    const gateway = criarLeadsGatewayFalso()
    gateway.programarFalhaDoAviso(erroDeRede('tempo esgotado'))
    const vm = (await montar(gateway)).vm as unknown as ReturnType<typeof useRelacionamento>

    const resultado = await vm.pedirAviso(DADOS)

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })

  test('em SSR, cada requisição recebe a própria instância, sem estado compartilhado', async () => {
    const gatewayA = criarLeadsGatewayFalso()
    const gatewayB = criarLeadsGatewayFalso()
    const vmA = (await montar(gatewayA)).vm as unknown as ReturnType<typeof useRelacionamento>
    const vmB = (await montar(gatewayB)).vm as unknown as ReturnType<typeof useRelacionamento>

    await vmA.pedirAviso(DADOS)
    await vmB.pedirAviso(DADOS)
    await vmB.pedirAviso(DADOS)

    expect(gatewayA.chamadasDeAviso).toHaveLength(1)
    expect(gatewayB.chamadasDeAviso).toHaveLength(2)
  })
})
