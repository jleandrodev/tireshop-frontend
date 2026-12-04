// T-1439: `GET /conta/sessao` — quem está na conta (200 também para visitante).
import { contaDaSessao, corpoDaSessao } from '../../../utils/mock-conta'
import { comRede, rotaDaConta, type PedidoDaRota } from '../../../utils/mock-conta-rota'

export function responderSessao(pedido: PedidoDaRota) {
  return comRede(pedido, () => ({
    tipo: 'ok',
    corpo: corpoDaSessao(contaDaSessao(pedido.sessaoId)),
  }))
}

export default rotaDaConta(responderSessao)
