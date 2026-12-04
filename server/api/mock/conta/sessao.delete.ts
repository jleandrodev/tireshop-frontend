// T-1439: `DELETE /conta/sessao` — sair. Sair sem estar dentro também é 200.
import { corpoDaSessao, encerrarSessao } from '../../../utils/mock-conta'
import { comRede, rotaDaConta, type PedidoDaRota } from '../../../utils/mock-conta-rota'

export function responderSair(pedido: PedidoDaRota) {
  return comRede(pedido, () => {
    encerrarSessao(pedido.sessaoId)
    return { tipo: 'ok', corpo: corpoDaSessao(undefined), sessao: null }
  })
}

export default rotaDaConta(responderSair)
