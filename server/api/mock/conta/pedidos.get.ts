// T-1440: `GET /conta/pedidos`, do mais recente ao mais antigo.
import { resumoDoPedido } from '../../../utils/mock-conta'
import { comConta, rotaDaConta, type PedidoDaRota } from '../../../utils/mock-conta-rota'

export function responderPedidos(pedido: PedidoDaRota) {
  return comConta(pedido, (conta) => ({
    tipo: 'ok',
    corpo: { itens: conta.pedidos.map(resumoDoPedido) },
  }))
}

export default rotaDaConta(responderPedidos)
