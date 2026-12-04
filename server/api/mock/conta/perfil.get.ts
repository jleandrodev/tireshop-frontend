// T-1442: `GET /conta/perfil`.
import { comConta, rotaDaConta, type PedidoDaRota } from '../../../utils/mock-conta-rota'

export function responderPerfil(pedido: PedidoDaRota) {
  return comConta(pedido, (conta) => ({ tipo: 'ok', corpo: conta.perfil }))
}

export default rotaDaConta(responderPerfil)
