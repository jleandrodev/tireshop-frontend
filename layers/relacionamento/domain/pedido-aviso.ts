import { erroDeValidacao, falha, ok, type ErroDeValidacao, type Result } from '#layers/shared'
import { Email, type EmailInvalido } from './email'

// T-0408 · REQ-04-21 (docs/domain/relacionamento.md): o pedido de aviso de chegada — o código do
// produto (Relacionamento só conhece o identificador, context-map.md) e um `Email` válido.
export const MENSAGEM_PRODUTO_NAO_INFORMADO = 'Produto não informado.'

export class PedidoAviso {
  private constructor(
    readonly produtoId: string,
    readonly email: Email,
  ) {}

  static de(dados: {
    produtoId: string
    email: string
  }): Result<PedidoAviso, EmailInvalido | ErroDeValidacao> {
    const produtoId = dados.produtoId.trim()
    if (!produtoId) {
      return falha(
        erroDeValidacao([{ campo: 'produtoId', mensagem: MENSAGEM_PRODUTO_NAO_INFORMADO }]),
      )
    }
    const email = Email.de(dados.email)
    if (!email.ok) return email
    return ok(new PedidoAviso(produtoId, email.valor))
  }
}
