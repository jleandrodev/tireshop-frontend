import type {
  ErroDeContrato,
  ErroDeRede,
  ErroDeValidacao,
  NaoEncontrado,
  Result,
} from '#layers/shared'
import type { EmailInvalido } from './email'
import type { InscricaoNewsletter } from './inscricao-newsletter'
import type { MensagemDeContato } from './mensagem-de-contato'
import type { PedidoAviso } from './pedido-aviso'

// T-0215 · REQ-02-12, REQ-02-13 (docs/domain/relacionamento.md): a porta de saída do contexto.
// T-0408 · REQ-04-21: `pedirAviso` entra com o produto sem estoque. O 422 do servidor vira
// `EmailInvalido` (com a mensagem dele) e o 404, `NaoEncontrado` (produto que não existe).
export type Confirmacao = { readonly mensagem: string }

export type ErroDeRelacionamento = ErroDeRede | ErroDeContrato | ErroDeValidacao

export type ErroDoAviso = ErroDeRelacionamento | EmailInvalido | NaoEncontrado

export type LeadsGateway = {
  assinar: (inscricao: InscricaoNewsletter) => Promise<Result<Confirmacao, ErroDeRelacionamento>>
  pedirAviso: (pedido: PedidoAviso) => Promise<Result<Confirmacao, ErroDoAviso>>
  // T-1446 · REQ-14-16 (proposta de contrato).
  enviarContato: (mensagem: MensagemDeContato) => Promise<Result<Confirmacao, ErroDeRelacionamento>>
}
