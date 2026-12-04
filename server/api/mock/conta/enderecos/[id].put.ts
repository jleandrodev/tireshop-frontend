// T-1442: `PUT /conta/enderecos/{id}`.
import { alterarEndereco } from '../../../../utils/mock-conta'
import {
  comConta,
  naoEncontrado,
  recusado,
  rotaDaConta,
  type PedidoDaRota,
} from '../../../../utils/mock-conta-rota'

export function responderAlterarEndereco(pedido: PedidoDaRota) {
  return comConta(pedido, (conta) => {
    const resultado = alterarEndereco(conta, pedido.parametro ?? '', pedido.corpo)
    if (resultado.tipo === 'nao_encontrado') {
      return naoEncontrado(pedido.instancia, 'Endereço não encontrado')
    }
    return resultado.tipo === 'ok'
      ? { tipo: 'ok', corpo: { itens: resultado.valor } }
      : recusado(resultado.erros)
  })
}

export default rotaDaConta(responderAlterarEndereco, 'id')
