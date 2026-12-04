import { NOTA_MAXIMA, NOTA_MINIMA } from '#layers/avaliacoes'
import { Email, MENSAGEM_EMAIL_INVALIDO } from '#layers/relacionamento'
import { erroDeValidacao, falha, ok, type ErroDeValidacao, type Result } from '#layers/shared'

// T-1605 · REQ-16-05 (docs/domain/blog.md): a nota e o comentário de um leitor. O que volta da API
// são só as avaliações aprovadas, sem o e-mail de quem enviou.
export const COMENTARIO_MAXIMO = 1500
export const NOME_MAXIMO = 60

export type AvaliacaoDoArtigo = {
  readonly id: string
  readonly nome: string
  readonly nota: number
  readonly comentario: string | null
  readonly publicadoEm: string
}

export type ResumoDasAvaliacoes = {
  /** `null`: ninguém avaliou ainda. */
  readonly media: number | null
  readonly total: number
  readonly totalComentarios: number
}

export type AvaliacoesDoArtigo = {
  readonly resumo: ResumoDasAvaliacoes
  readonly itens: readonly AvaliacaoDoArtigo[]
  readonly pagina: number
  readonly porPagina: number
  readonly total: number
  readonly totalPaginas: number
  /** Dado de exemplo: não vira dado estruturado. */
  readonly ilustrativo: boolean
}

export type DadosDoEnvio = {
  readonly nome: string
  readonly email: string
  readonly nota: number | null
  readonly comentario: string
}

export type EnvioDeAvaliacao = {
  readonly nome: string
  readonly email: string
  readonly nota: number
  readonly comentario: string | null
}

function notaValida(nota: number | null): nota is number {
  return nota !== null && Number.isInteger(nota) && nota >= NOTA_MINIMA && nota <= NOTA_MAXIMA
}

/** Valida e normaliza; a recusa traz um item por campo, com a frase pronta para a tela. */
export function criarEnvioDeAvaliacao(
  dados: DadosDoEnvio,
): Result<EnvioDeAvaliacao, ErroDeValidacao> {
  const nome = dados.nome.trim()
  const comentario = dados.comentario.trim()
  const email = Email.de(dados.email)

  const campos: { campo: string; mensagem: string }[] = []
  const recusar = (campo: string, mensagem: string) => campos.push({ campo, mensagem })
  if (nome.length < 2) recusar('nome', 'Digite o seu nome.')
  else if (nome.length > NOME_MAXIMO) recusar('nome', `Use até ${NOME_MAXIMO} letras no nome.`)
  if (!email.ok) recusar('email', MENSAGEM_EMAIL_INVALIDO)
  if (!notaValida(dados.nota)) recusar('nota', 'Escolha uma nota de 1 a 5 estrelas.')
  if (comentario.length > COMENTARIO_MAXIMO) {
    recusar('comentario', `O comentário pode ter até ${COMENTARIO_MAXIMO} letras.`)
  }
  if (campos.length > 0 || !email.ok || !notaValida(dados.nota)) {
    return falha(erroDeValidacao(campos))
  }

  return ok({
    nome,
    email: email.valor.valor,
    nota: dados.nota,
    comentario: comentario || null,
  })
}
