// T-1439: `POST /conta/cadastro` — cria a conta (pessoa física) e já entra.
import { abrirSessao, cadastrarConta, corpoDaSessao } from '../../../utils/mock-conta'
import { comRede, recusado, rotaDaConta, type PedidoDaRota } from '../../../utils/mock-conta-rota'

export function responderCadastro(pedido: PedidoDaRota) {
  return comRede(pedido, () => {
    const resultado = cadastrarConta(pedido.corpo, pedido.base)
    if (resultado.tipo !== 'ok') return recusado(resultado.erros)
    return {
      tipo: 'ok',
      status: 201,
      corpo: corpoDaSessao(resultado.valor),
      sessao: abrirSessao(resultado.valor),
    }
  })
}

export default rotaDaConta(responderCadastro)
