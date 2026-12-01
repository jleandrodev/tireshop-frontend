import { erroDeContrato, falha, type ClienteHttp, type ErroDoKernel } from '#layers/shared'
import { lojaNaoEncontrada, type ErroDeLojas } from '../../domain/erros'
import type { LojaRepository } from '../../domain/portas'
import { paraHubDeLojas } from './hub-de-lojas.mapper'
import { HubDeLojasSchema } from './hub-de-lojas.schema'
import { paraLoja } from './loja.mapper'
import { LojaSchema } from './loja.schema'

// T-1210 · REQ-12-23, REQ-12-25 (ADR 0003, ADR 0004): a única porta de saída HTTP do contexto
// Lojas, pelo `ClienteHttp` (que já valida a resposta no schema e transforma 5xx e falha de rede
// em `ErroDeRede`). 404 em `/lojas/{slug}` vira `LojaNaoEncontrada` (a página responde 404); o
// resto do `ErroDoKernel` que não cabe na porta (404 no hub, 422) vira `ErroDeContrato`, como no
// Catálogo (T-0410).
function paraErroDeLojas(erro: ErroDoKernel, endpoint: string): ErroDeLojas {
  if (erro.tipo === 'ErroDeRede' || erro.tipo === 'ErroDeContrato') return erro
  return erroDeContrato(endpoint, '', `resposta inesperada do servidor: ${erro.tipo}`)
}

export function criarHttpLojaRepository(clienteHttp: ClienteHttp): LojaRepository {
  return {
    listar: async () => {
      const resultado = await clienteHttp.obter('/lojas', { schema: HubDeLojasSchema })
      if (!resultado.ok) return falha(paraErroDeLojas(resultado.erro, 'GET /lojas'))
      return paraHubDeLojas(resultado.valor)
    },

    obter: async (slug) => {
      const caminho = `/lojas/${encodeURIComponent(slug.valor)}`
      const resultado = await clienteHttp.obter(caminho, { schema: LojaSchema })
      if (!resultado.ok) {
        if (resultado.erro.tipo === 'NaoEncontrado') return falha(lojaNaoEncontrada(slug.valor))
        return falha(paraErroDeLojas(resultado.erro, 'GET /lojas/{slug}'))
      }
      return paraLoja(resultado.valor)
    },
  }
}
