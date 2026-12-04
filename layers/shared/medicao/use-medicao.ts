import { hasInjectionContext, inject, type InjectionKey } from 'vue'
import { MEDIDOR_NULO, type Medidor } from '../domain/medicao'

// T-1706 · REQ-17-03 (ADR 0002): a porta de medição chega por injeção
// (app/plugins/02.medicao.client.ts). No servidor e nos testes que não a fornecem, nada é medido.
export const SIMBOLO_MEDIDOR: InjectionKey<Medidor> = Symbol('medidor')

export function useMedicao(): Medidor {
  return hasInjectionContext() ? inject(SIMBOLO_MEDIDOR, MEDIDOR_NULO) : MEDIDOR_NULO
}
