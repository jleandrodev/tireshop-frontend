import { inject, type InjectionKey } from 'vue'
import type { Result } from '#layers/shared'
import { assinarNewsletter as assinarNewsletterCasoDeUso } from '../../application/assinar-newsletter'
import { enviarContato as enviarContatoCasoDeUso } from '../../application/enviar-contato'
import { pedirAviso as pedirAvisoCasoDeUso } from '../../application/pedir-aviso'
import type {
  Confirmacao,
  ErroDeRelacionamento,
  ErroDoAviso,
  LeadsGateway,
} from '../../domain/portas'
import type { DadosDoContato } from '../../domain/mensagem-de-contato'

// T-0218 · REQ-02-12, REQ-02-13 (ADR 0002, ADR 0007): o `LeadsGateway` nasce num lugar só
// (app/plugins/16.relacionamento.ts) e chega aqui por injeção — nunca por
// `criarHttpLeadsGateway` direto num componente de tela.
export const SIMBOLO_LEADS_GATEWAY: InjectionKey<LeadsGateway> = Symbol('leadsGateway')

export function useRelacionamento(): {
  assinarNewsletter: (dados: {
    email: string
    whatsapp?: string
  }) => Promise<Result<Confirmacao, ErroDeRelacionamento>>
  pedirAviso: (dados: {
    produtoId: string
    email: string
  }) => Promise<Result<Confirmacao, ErroDoAviso>>
  enviarContato: (dados: DadosDoContato) => Promise<Result<Confirmacao, ErroDeRelacionamento>>
} {
  const gateway = inject(SIMBOLO_LEADS_GATEWAY)
  if (!gateway) {
    throw new Error(
      'useRelacionamento: nenhum LeadsGateway foi fornecido (ver app/plugins/16.relacionamento.ts)',
    )
  }

  return {
    assinarNewsletter: (dados) => assinarNewsletterCasoDeUso(gateway, dados),
    // T-0416 · REQ-04-21: o Avise-me usa o mesmo `LeadsGateway` (app/plugins/16.relacionamento.ts).
    pedirAviso: (dados) => pedirAvisoCasoDeUso(gateway, dados),
    // T-1446 · REQ-14-16: o formulário da página de contato.
    enviarContato: (dados) => enviarContatoCasoDeUso(gateway, dados),
  }
}
