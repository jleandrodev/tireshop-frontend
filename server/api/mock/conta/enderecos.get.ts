// T-1442: `GET /conta/enderecos`.
import { comConta, rotaDaConta, type PedidoDaRota } from '../../../utils/mock-conta-rota'

export function responderEnderecos(pedido: PedidoDaRota) {
  return comConta(pedido, (conta) => ({ tipo: 'ok', corpo: { itens: conta.enderecos } }))
}

export default rotaDaConta(responderEnderecos)
