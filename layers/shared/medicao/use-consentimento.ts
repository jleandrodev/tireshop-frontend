import { computed, type ComputedRef } from 'vue'
import {
  CHAVE_DO_CONSENTIMENTO,
  escolhaParaGuardar,
  lerEscolha,
  type EscolhaDeConsentimento,
} from '../domain/consentimento'

// T-1702/T-1707 · REQ-17-01: a escolha de quem está vendo, lida do navegador. `undefined`: ainda
// não lida (no servidor, sempre). Sem `localStorage` (bloqueado), a escolha vale só nesta visita.
type Estado = { escolha: EscolhaDeConsentimento | null | undefined; reaberto: boolean }

export function useConsentimento(): {
  escolha: ComputedRef<EscolhaDeConsentimento | null | undefined>
  perguntando: ComputedRef<boolean>
  ler: () => void
  decidir: (escolha: EscolhaDeConsentimento) => void
  reabrir: () => void
} {
  const estado = useState<Estado>('consentimento', () => ({
    escolha: undefined,
    reaberto: false,
  }))

  return {
    escolha: computed(() => estado.value.escolha),
    perguntando: computed(() => estado.value.escolha === null || estado.value.reaberto),
    ler() {
      if (estado.value.escolha !== undefined) return
      let guardado: string | null = null
      try {
        guardado = localStorage.getItem(CHAVE_DO_CONSENTIMENTO)
      } catch {
        // bloqueado: pergunta de novo
      }
      estado.value = { escolha: lerEscolha(guardado), reaberto: false }
    },
    decidir(escolha) {
      estado.value = { escolha, reaberto: false }
      try {
        localStorage.setItem(CHAVE_DO_CONSENTIMENTO, escolhaParaGuardar(escolha))
      } catch {
        // bloqueado: não grava, e o aviso volta na próxima visita
      }
    },
    reabrir() {
      estado.value = { ...estado.value, reaberto: true }
    },
  }
}
