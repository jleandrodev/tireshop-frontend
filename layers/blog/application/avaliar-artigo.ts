import {
  erroDeValidacao,
  falha,
  naoEncontrado,
  Slug,
  type ErroDeValidacao,
  type NaoEncontrado,
  type Result,
} from '#layers/shared'
import {
  criarEnvioDeAvaliacao,
  type AvaliacoesDoArtigo,
  type DadosDoEnvio,
} from '../domain/avaliacao-do-artigo'
import type {
  AvaliacoesDoArtigoGateway,
  ConfirmacaoDaAvaliacao,
  ErroDoBlog,
  ErroDoEnvio,
} from '../domain/portas'

// T-1607 · REQ-16-05: lista as avaliações aprovadas e envia uma nova para moderação. Nada do que o
// leitor digita é guardado no navegador.
const ARTIGO = 'Artigo não encontrado'

export function listarAvaliacoesDoArtigo(
  gateway: AvaliacoesDoArtigoGateway,
  slug: string,
  pagina: number,
): Promise<Result<AvaliacoesDoArtigo, ErroDeValidacao | NaoEncontrado | ErroDoBlog>> {
  const valido = Slug.de(slug)
  if (!valido.ok) return Promise.resolve(falha(naoEncontrado(ARTIGO)))
  if (!Number.isInteger(pagina) || pagina < 1) {
    return Promise.resolve(
      falha(erroDeValidacao([{ campo: 'pagina', mensagem: `Página inválida: ${pagina}.` }])),
    )
  }
  return gateway.listar(valido.valor, pagina)
}

export async function avaliarArtigo(
  gateway: AvaliacoesDoArtigoGateway,
  slug: string,
  dados: DadosDoEnvio,
  agora: number = Date.now(),
): Promise<Result<ConfirmacaoDaAvaliacao, ErroDoEnvio>> {
  const valido = Slug.de(slug)
  if (!valido.ok) return falha(naoEncontrado(ARTIGO))
  const envio = criarEnvioDeAvaliacao(dados, agora)
  if (!envio.ok) return envio
  return gateway.enviar(valido.valor, envio.valor)
}
