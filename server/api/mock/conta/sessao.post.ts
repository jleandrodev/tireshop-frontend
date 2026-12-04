// T-1439: `POST /conta/sessao` — entrar. A recusa não diz se foi o e-mail ou a senha.
import { abrirSessao, autenticar, corpoDaSessao, encerrarSessao } from '../../../utils/mock-conta'
import {
  comRede,
  naoAutenticado,
  rotaDaConta,
  type PedidoDaRota,
} from '../../../utils/mock-conta-rota'

export function responderEntrar(pedido: PedidoDaRota) {
  return comRede(pedido, () => {
    const dados = (pedido.corpo ?? {}) as { email?: unknown; senha?: unknown }
    const conta = autenticar(String(dados.email ?? ''), String(dados.senha ?? ''), pedido.base)
    if (!conta) return naoAutenticado(pedido.instancia, 'E-mail ou senha incorretos.')
    encerrarSessao(pedido.sessaoId)
    return { tipo: 'ok', corpo: corpoDaSessao(conta), sessao: abrirSessao(conta) }
  })
}

export default rotaDaConta(responderEntrar)
