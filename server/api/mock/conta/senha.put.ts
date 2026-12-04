// T-1442: `PUT /conta/senha`.
import { alterarSenha } from '../../../utils/mock-conta'
import { comConta, recusado, rotaDaConta, type PedidoDaRota } from '../../../utils/mock-conta-rota'

export function responderAlterarSenha(pedido: PedidoDaRota) {
  return comConta(pedido, (conta) => {
    const resultado = alterarSenha(conta, pedido.corpo)
    return resultado.tipo === 'ok'
      ? { tipo: 'ok', corpo: resultado.valor }
      : recusado(resultado.erros)
  })
}

export default rotaDaConta(responderAlterarSenha)
