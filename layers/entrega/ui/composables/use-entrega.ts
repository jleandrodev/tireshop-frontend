import { inject, type InjectionKey } from 'vue'
import type { Result } from '#layers/shared'
import {
  simularFrete as simularFreteCasoDeUso,
  type EntradaDaSimulacao,
  type ErroDaSimulacao,
} from '../../application/simular-frete'
import type { FreteGateway } from '../../domain/portas'
import type { SimulacaoDeFrete } from '../../domain/simulacao-de-frete'

// T-0416 · REQ-04-09 (ADR 0002, ADR 0007): o `FreteGateway` nasce num lugar só
// (app/plugins/14.entrega.ts) e chega aqui por injeção — nunca por `criarHttpFreteGateway`
// direto num componente de tela.
export const SIMBOLO_FRETE_GATEWAY: InjectionKey<FreteGateway> = Symbol('freteGateway')

export function useEntrega(): {
  simularFrete: (entrada: EntradaDaSimulacao) => Promise<Result<SimulacaoDeFrete, ErroDaSimulacao>>
} {
  const gateway = inject(SIMBOLO_FRETE_GATEWAY)
  if (!gateway) {
    throw new Error('useEntrega: nenhum FreteGateway foi fornecido (ver app/plugins/14.entrega.ts)')
  }
  return {
    simularFrete: (entrada) => simularFreteCasoDeUso(gateway, entrada),
  }
}
