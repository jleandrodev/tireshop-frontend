import {
  erroDeContrato,
  falha,
  ok,
  Pagina,
  type ClienteHttp,
  type ErroDoKernel,
} from '#layers/shared'
import type { Avaliacao } from '../../domain/avaliacao'
import { AVALIACOES_NO_CARROSSEL, AVALIACOES_POR_VEZ } from '../../domain/fatia-de-avaliacoes'
import type { AvaliacoesGateway, ErroDeAvaliacoes } from '../../domain/portas'
import { ResumoAvaliacoes } from '../../domain/resumo-avaliacoes'
import { paraPaginaDeAvaliacoes, paraResumoAvaliacoes } from './avaliacoes.mapper'
import { FatiaDeAvaliacoesSchema, ResumoDeAvaliacoesSchema } from './avaliacoes.schema'

// T-0706 · REQ-07-07, REQ-07-09 (ADR 0003, ADR 0010, ADR 0012): a única porta de saída HTTP do
// contexto Avaliações. Só fala com a API da TireShop, pelo `ClienteHttp` (o `apiBase` é dele):
// nenhum script, iframe ou pedido a terceiro. A página `n` da lista é `deslocamento = 6 + (n − 1)
// × 5` e `limite = 5` (spec 07, seção 4). 404 nos endpoints do produto é "sem avaliações" (a
// seção some; a página de produto já respondeu 404 antes, se o produto não existe).
export function deslocamentoDaPagina(pagina: number): number {
  return AVALIACOES_NO_CARROSSEL + (pagina - 1) * AVALIACOES_POR_VEZ
}

function paraErroDeAvaliacoes(erro: ErroDoKernel, endpoint: string): ErroDeAvaliacoes {
  if (erro.tipo === 'ErroDeRede' || erro.tipo === 'ErroDeContrato') return erro
  return erroDeContrato(endpoint, '', `resposta inesperada do servidor: ${erro.tipo}`)
}

function paginaVazia(pagina: number): Pagina<Avaliacao> {
  const resultado = Pagina.de<Avaliacao>({
    pagina,
    porPagina: AVALIACOES_POR_VEZ,
    total: 0,
    itens: [],
  })
  if (!resultado.ok) throw new Error(resultado.erro.motivo)
  return resultado.valor
}

export function criarHttpAvaliacoesGateway(clienteHttp: ClienteHttp): AvaliacoesGateway {
  return {
    resumoDaLoja: async () => {
      const endpoint = 'GET /avaliacoes/resumo'
      const resultado = await clienteHttp.obter('/avaliacoes/resumo', {
        schema: ResumoDeAvaliacoesSchema,
      })
      if (!resultado.ok) return falha(paraErroDeAvaliacoes(resultado.erro, endpoint))
      return paraResumoAvaliacoes(resultado.valor, endpoint)
    },

    resumoDoProduto: async (produtoId) => {
      const caminho = `/produtos/${encodeURIComponent(produtoId)}/avaliacoes/resumo`
      const endpoint = `GET ${caminho}`
      const resultado = await clienteHttp.obter(caminho, { schema: ResumoDeAvaliacoesSchema })
      if (!resultado.ok) {
        if (resultado.erro.tipo === 'NaoEncontrado') return ok(ResumoAvaliacoes.semAvaliacoes())
        return falha(paraErroDeAvaliacoes(resultado.erro, endpoint))
      }
      return paraResumoAvaliacoes(resultado.valor, endpoint)
    },

    doProduto: async (produtoId, pagina) => {
      const caminho = `/produtos/${encodeURIComponent(produtoId)}/avaliacoes`
      const endpoint = `GET ${caminho}`
      const resultado = await clienteHttp.obter(caminho, {
        consulta: { deslocamento: deslocamentoDaPagina(pagina), limite: AVALIACOES_POR_VEZ },
        schema: FatiaDeAvaliacoesSchema,
      })
      if (!resultado.ok) {
        if (resultado.erro.tipo === 'NaoEncontrado') return ok(paginaVazia(pagina))
        return falha(paraErroDeAvaliacoes(resultado.erro, endpoint))
      }
      return paraPaginaDeAvaliacoes(resultado.valor, pagina, endpoint)
    },
  }
}
