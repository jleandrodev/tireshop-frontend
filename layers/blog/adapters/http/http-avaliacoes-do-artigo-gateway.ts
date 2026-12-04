import {
  erroDeContrato,
  falha,
  type ClienteHttp,
  type ErroDoKernel,
  type Result,
} from '#layers/shared'
import type { AvaliacoesDoArtigoGateway, ErroDoBlog, ErroDoEnvio } from '../../domain/portas'
import { AvaliacoesDoArtigoSchema, ConfirmacaoDaAvaliacaoSchema } from './blog.schema'

// T-1610 · REQ-16-05: lista as avaliações aprovadas e envia uma para moderação (202). O 429 chega
// do cliente HTTP como `ErroDeRede`, com a frase do servidor.
function paraErroDoEnvio(endpoint: string, erro: ErroDoKernel): ErroDoEnvio {
  if (erro.tipo === 'NaoAutorizado') {
    return erroDeContrato(endpoint, '', 'resposta inesperada do servidor: NaoAutorizado')
  }
  return erro
}

export function criarHttpAvaliacoesDoArtigoGateway(
  clienteHttp: ClienteHttp,
): AvaliacoesDoArtigoGateway {
  const caminhoDe = (slug: string) => `/blog/artigos/${slug}/avaliacoes`
  return {
    listar: async (slug, pagina) => {
      const caminho = caminhoDe(slug.valor)
      const resultado = await clienteHttp.obter(caminho, {
        schema: AvaliacoesDoArtigoSchema,
        consulta: { pagina },
      })
      if (resultado.ok) return resultado
      const erro = paraErroDoEnvio(`GET ${caminho}`, resultado.erro)
      if (erro.tipo !== 'ErroDeValidacao') return falha(erro)
      const semValidacao: ErroDoBlog = erroDeContrato(
        `GET ${caminho}`,
        '',
        'resposta inesperada do servidor: ErroDeValidacao',
      )
      return falha(semValidacao)
    },
    enviar: async (slug, envio): ReturnType<AvaliacoesDoArtigoGateway['enviar']> => {
      const caminho = caminhoDe(slug.valor)
      const resultado: Result<{ mensagem: string }, ErroDoKernel> = await clienteHttp.enviar(
        'POST',
        caminho,
        envio,
        { schema: ConfirmacaoDaAvaliacaoSchema },
      )
      if (resultado.ok) return resultado
      return falha(paraErroDoEnvio(`POST ${caminho}`, resultado.erro))
    },
  }
}
