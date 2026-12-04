import type { Result } from '#layers/shared'
import { criarMensagemDeContato, type DadosDoContato } from '../domain/mensagem-de-contato'
import type { Confirmacao, ErroDeRelacionamento, LeadsGateway } from '../domain/portas'

// T-1446 · REQ-14-16: valida antes de chamar a porta; nada fica guardado no navegador.
export async function enviarContato(
  gateway: LeadsGateway,
  dados: DadosDoContato,
): Promise<Result<Confirmacao, ErroDeRelacionamento>> {
  const mensagem = criarMensagemDeContato(dados)
  if (!mensagem.ok) return mensagem
  return gateway.enviarContato(mensagem.valor)
}
