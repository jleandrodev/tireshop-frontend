// T-1439: `POST /conta/recuperar-senha` — a mesma resposta, exista ou não a conta. O mock não
// envia e-mail.
import { comRede, recusado, rotaDaConta, type PedidoDaRota } from '../../../utils/mock-conta-rota'

export function responderRecuperarSenha(pedido: PedidoDaRota) {
  return comRede(pedido, () => {
    const email = String((pedido.corpo as { email?: unknown } | undefined)?.email ?? '')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return recusado([
        { campo: 'email', mensagem: 'Digite um e-mail válido, como nome@exemplo.com.br.' },
      ])
    }
    return {
      tipo: 'ok',
      corpo: {
        mensagem:
          'Se este e-mail tiver uma conta, você vai receber as instruções para criar uma senha nova.',
      },
    }
  })
}

export default rotaDaConta(responderRecuperarSenha)
