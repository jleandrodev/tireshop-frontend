// T-1442: `DELETE /conta/enderecos/{id}`.
import { removerEndereco } from '../../../../utils/mock-conta'
import {
  comConta,
  naoEncontrado,
  rotaDaConta,
  type PedidoDaRota,
} from '../../../../utils/mock-conta-rota'

export function responderRemoverEndereco(pedido: PedidoDaRota) {
  return comConta(pedido, (conta) => {
    const resultado = removerEndereco(conta, pedido.parametro ?? '')
    return resultado.tipo === 'ok'
      ? { tipo: 'ok', corpo: { itens: resultado.valor } }
      : naoEncontrado(pedido.instancia, 'Endereço não encontrado')
  })
}

export default rotaDaConta(responderRemoverEndereco, 'id')
