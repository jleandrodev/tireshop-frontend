// T-1705 · REQ-17-02, REQ-17-03 (ADR 0012, ADR 0016): o adaptador do `dataLayer`, de onde o Google
// Tag Manager lê. Consent Mode v2: tudo negado por padrão, e a escolha do visitante atualiza. Antes
// de um evento de comércio, `ecommerce: null` limpa o anterior (recomendação do GA4).
import type { EscolhaDeConsentimento } from '../../domain/consentimento'
import type { EventoDeMedicao, Medidor } from '../../domain/medicao'

export type JanelaComDataLayer = { dataLayer?: unknown[] }

const SINAIS = ['ad_storage', 'ad_user_data', 'ad_personalization', 'analytics_storage'] as const

function sinais(valor: 'granted' | 'denied'): Record<string, string> {
  return Object.fromEntries(SINAIS.map((sinal) => [sinal, valor]))
}

export type MedidorDoDataLayer = Medidor & {
  consentir(escolha: EscolhaDeConsentimento): void
}

export function criarMedidorDoDataLayer(janela: JanelaComDataLayer): MedidorDoDataLayer {
  const camada = (janela.dataLayer ??= [])
  // O Consent Mode só reconhece o objeto `arguments`, como no trecho oficial do `gtag`.
  const gtag: (...args: unknown[]) => void = function () {
    // eslint-disable-next-line prefer-rest-params
    camada.push(arguments)
  }
  gtag('consent', 'default', sinais('denied'))

  return {
    consentir(escolha) {
      gtag('consent', 'update', sinais(escolha === 'aceito' ? 'granted' : 'denied'))
    },
    registrar(evento: EventoDeMedicao) {
      const { nome, ...campos } = evento
      if ('ecommerce' in campos) camada.push({ ecommerce: null })
      camada.push({ event: nome, ...campos })
    },
  }
}
