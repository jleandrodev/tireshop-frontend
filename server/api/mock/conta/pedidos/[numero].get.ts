// T-1441: `GET /conta/pedidos/{numero}`. Pedido de outra pessoa é "não encontrado".
import {
  comConta,
  naoEncontrado,
  rotaDaConta,
  type PedidoDaRota,
} from '../../../../utils/mock-conta-rota'

export function responderPedido(pedido: PedidoDaRota) {
  return comConta(pedido, (conta) => {
    const achado = conta.pedidos.find((p) => p.numero === pedido.parametro)
    return achado
      ? { tipo: 'ok', corpo: achado }
      : naoEncontrado(pedido.instancia, 'Pedido não encontrado')
  })
}

export default rotaDaConta(responderPedido, 'numero')
