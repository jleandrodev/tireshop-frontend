// T-1442: `POST /conta/enderecos`.
import { criarEndereco } from '../../../utils/mock-conta'
import { comConta, recusado, rotaDaConta, type PedidoDaRota } from '../../../utils/mock-conta-rota'

export function responderCriarEndereco(pedido: PedidoDaRota) {
  return comConta(pedido, (conta) => {
    const resultado = criarEndereco(conta, pedido.corpo)
    return resultado.tipo === 'ok'
      ? { tipo: 'ok', status: 201, corpo: { itens: resultado.valor } }
      : recusado(resultado.erros)
  })
}

export default rotaDaConta(responderCriarEndereco)
