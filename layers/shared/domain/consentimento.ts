// T-1702 · REQ-17-01 (RF-28, ADR 0016): a escolha do visitante sobre medição e anúncios. Só a
// escolha fica no navegador, sem dado pessoal. O aceite antigo ("1", do botão "Entendi") não
// perguntava sobre medição: vale como ainda não decidido.
export const CHAVE_DO_CONSENTIMENTO = 'ts-cookies'

export type EscolhaDeConsentimento = 'aceito' | 'recusado'

export function lerEscolha(guardado: string | null): EscolhaDeConsentimento | null {
  if (!guardado) return null
  try {
    const lido: unknown = JSON.parse(guardado)
    if (typeof lido !== 'object' || lido === null) return null
    const { v, medicao } = lido as { v?: unknown; medicao?: unknown }
    if (v !== 2 || typeof medicao !== 'boolean') return null
    return medicao ? 'aceito' : 'recusado'
  } catch {
    return null
  }
}

export function escolhaParaGuardar(escolha: EscolhaDeConsentimento): string {
  return JSON.stringify({ v: 2, medicao: escolha === 'aceito' })
}
