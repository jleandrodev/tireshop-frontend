import { falha, naoEncontrado, type Result } from '#layers/shared'
import type { Pedido, PedidoResumo } from '../domain/pedido'
import type { ContaGateway, ErroDaConta } from '../domain/portas'

// T-1440, T-1441 · REQ-14-10, REQ-14-11: os pedidos de quem está na conta.
export function listarPedidos(
  gateway: ContaGateway,
): Promise<Result<readonly PedidoResumo[], ErroDaConta>> {
  return gateway.listarPedidos()
}

export async function obterPedido(
  gateway: ContaGateway,
  numero: string,
): Promise<Result<Pedido, ErroDaConta>> {
  if (!/^[A-Za-z0-9-]{1,30}$/.test(numero)) return falha(naoEncontrado('Pedido não encontrado'))
  return gateway.obterPedido(numero)
}
