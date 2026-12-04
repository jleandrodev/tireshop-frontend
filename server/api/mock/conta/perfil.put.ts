// T-1442: `PUT /conta/perfil`.
import { alterarPerfil } from '../../../utils/mock-conta'
import { comConta, recusado, rotaDaConta, type PedidoDaRota } from '../../../utils/mock-conta-rota'

export function responderAlterarPerfil(pedido: PedidoDaRota) {
  return comConta(pedido, (conta) => {
    const resultado = alterarPerfil(conta, pedido.corpo, pedido.base)
    return resultado.tipo === 'ok'
      ? { tipo: 'ok', corpo: resultado.valor }
      : recusado(resultado.erros)
  })
}

export default rotaDaConta(responderAlterarPerfil)
