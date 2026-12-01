import type { Result } from '#layers/shared'
import { PedidoAviso } from '../domain/pedido-aviso'
import type { Confirmacao, ErroDoAviso, LeadsGateway } from '../domain/portas'

// T-0408 · REQ-04-21 (docs/domain/relacionamento.md, RNF-08): valida localmente antes de chamar a
// porta — um e-mail obviamente errado nunca gera tráfego. O e-mail não fica guardado: vive só no
// `PedidoAviso` desta chamada.
export async function pedirAviso(
  gateway: LeadsGateway,
  dados: { produtoId: string; email: string },
): Promise<Result<Confirmacao, ErroDoAviso>> {
  const pedido = PedidoAviso.de(dados)
  if (!pedido.ok) return pedido
  return gateway.pedirAviso(pedido.valor)
}
