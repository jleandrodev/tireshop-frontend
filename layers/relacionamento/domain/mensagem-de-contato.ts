import { erroDeValidacao, falha, ok, type ErroDeValidacao, type Result } from '#layers/shared'
import { Email, MENSAGEM_EMAIL_INVALIDO } from './email'
import { Telefone } from './telefone'

// T-1446 · REQ-14-16 (P25, docs/domain/relacionamento.md): o contato por escrito. Os assuntos são
// uma lista fechada (proposta de contrato); o número do pedido é opcional.
export const ASSUNTOS_DO_CONTATO = [
  { valor: 'pedido', rotulo: 'Meu pedido' },
  { valor: 'entrega', rotulo: 'Entrega e prazo' },
  { valor: 'troca_garantia', rotulo: 'Troca ou garantia' },
  { valor: 'produto', rotulo: 'Dúvida sobre um pneu' },
  { valor: 'outro', rotulo: 'Outro assunto' },
] as const

export type AssuntoDoContato = (typeof ASSUNTOS_DO_CONTATO)[number]['valor']

export const MENSAGEM_MINIMA = 10
export const MENSAGEM_MAXIMA = 2000

export type DadosDoContato = {
  readonly nome: string
  readonly email: string
  readonly telefone: string
  readonly assunto: string
  readonly numeroPedido: string
  readonly mensagem: string
}

export type MensagemDeContato = {
  readonly nome: string
  readonly email: string
  readonly telefone: string
  readonly assunto: AssuntoDoContato
  readonly numeroPedido: string | null
  readonly mensagem: string
}

function assuntoConhecido(valor: string): valor is AssuntoDoContato {
  return ASSUNTOS_DO_CONTATO.some((assunto) => assunto.valor === valor)
}

/** Valida e normaliza; a recusa traz um item por campo, com a frase pronta para a tela. */
export function criarMensagemDeContato(
  dados: DadosDoContato,
): Result<MensagemDeContato, ErroDeValidacao> {
  const nome = dados.nome.trim()
  const mensagem = dados.mensagem.trim()
  const email = Email.de(dados.email)
  const telefone = Telefone.de(dados.telefone)
  const assunto = assuntoConhecido(dados.assunto) ? dados.assunto : undefined

  const campos: { campo: string; mensagem: string }[] = []
  const recusar = (campo: string, texto: string) => campos.push({ campo, mensagem: texto })
  if (nome.length < 2) recusar('nome', 'Digite o seu nome.')
  if (!email.ok) recusar('email', MENSAGEM_EMAIL_INVALIDO)
  if (!telefone.ok) recusar('telefone', 'Digite o telefone com DDD: 10 ou 11 números.')
  if (!assunto) recusar('assunto', 'Escolha o assunto.')
  if (mensagem.length < MENSAGEM_MINIMA) {
    recusar('mensagem', `Escreva a mensagem com pelo menos ${MENSAGEM_MINIMA} letras.`)
  } else if (mensagem.length > MENSAGEM_MAXIMA) {
    recusar('mensagem', `A mensagem pode ter até ${MENSAGEM_MAXIMA} letras.`)
  }
  if (campos.length > 0 || !email.ok || !telefone.ok || !assunto) {
    return falha(erroDeValidacao(campos))
  }

  return ok({
    nome,
    email: email.valor.valor,
    telefone: telefone.valor.valor,
    assunto,
    numeroPedido: dados.numeroPedido.trim() || null,
    mensagem,
  })
}
