import {
  erroDeContrato,
  falha,
  ok,
  type ClienteHttp,
  type ErroDoKernel,
  type Result,
  type Slug,
} from '#layers/shared'
import type { Institucional } from '../../domain/institucional'
import type { ResumoDePolitica } from '../../domain/menu-de-politicas'
import type { PaginaEmBlocos } from '../../domain/pagina-em-blocos'
import type { PaginaInicial } from '../../domain/pagina-inicial'
import type { Politica } from '../../domain/politica'
import {
  paginaNaoEncontrada,
  type ConteudoRepository,
  type ErroDeConteudo,
  type PaginaNaoEncontrada,
} from '../../domain/portas'
import { paraInstitucional } from './institucional.mapper'
import { InstitucionalSchema } from './institucional.schema'
import { paraPaginaEmBlocos } from './pagina-em-blocos.mapper'
import { PaginaEmBlocosSchema } from './pagina-em-blocos.schema'
import { paraPaginaInicial } from './pagina-inicial.mapper'
import { PaginaInicialSchema } from './pagina-inicial.schema'
import { paraPolitica, paraResumosDePoliticas } from './politica.mapper'
import { ListaDePoliticasSchema, PoliticaSchema } from './politica.schema'

// Mesmo padrão de http-navegacao-repository.ts: num recurso só, sem parâmetro (`/home`,
// `/politicas`), 404 e 422 do ErroDoKernel viram ErroDeContrato (resposta que não é a esperada).
function paraErroDeConteudo(endpoint: string, erro: ErroDoKernel): ErroDeConteudo {
  if (erro.tipo === 'ErroDeRede' || erro.tipo === 'ErroDeContrato') return erro
  return erroDeContrato(endpoint, '', `resposta inesperada do servidor: ${erro.tipo}`)
}

// T-0903 · REQ-09-01, REQ-09-17 (ADR 0003): `ConteudoRepository` por HTTP.
// T-1006 · REQ-10-10, REQ-10-11, REQ-10-13: a lista das políticas e uma política por slug; o 404
// da política (e só dela) vira `PaginaNaoEncontrada`. T-1104 · REQ-11-13: o institucional.
export function criarHttpConteudoRepository(clienteHttp: ClienteHttp): ConteudoRepository {
  return {
    paginaInicial: async (): Promise<Result<PaginaInicial, ErroDeConteudo>> => {
      const resultado = await clienteHttp.obter('/home', { schema: PaginaInicialSchema })
      if (!resultado.ok) return falha(paraErroDeConteudo('GET /home', resultado.erro))
      return paraPaginaInicial(resultado.valor)
    },

    politicas: async (): Promise<Result<ResumoDePolitica[], ErroDeConteudo>> => {
      const resultado = await clienteHttp.obter('/politicas', { schema: ListaDePoliticasSchema })
      if (!resultado.ok) return falha(paraErroDeConteudo('GET /politicas', resultado.erro))
      return ok(paraResumosDePoliticas(resultado.valor))
    },

    politica: async (
      slug: Slug,
    ): Promise<Result<Politica, PaginaNaoEncontrada | ErroDeConteudo>> => {
      const caminho = `/politicas/${slug.valor}`
      const resultado = await clienteHttp.obter(caminho, { schema: PoliticaSchema })
      if (!resultado.ok) {
        if (resultado.erro.tipo === 'NaoEncontrado') return falha(paginaNaoEncontrada(slug.valor))
        return falha(paraErroDeConteudo(`GET ${caminho}`, resultado.erro))
      }
      return paraPolitica(resultado.valor)
    },

    institucional: async (): Promise<Result<Institucional, ErroDeConteudo>> => {
      const resultado = await clienteHttp.obter('/institucional', { schema: InstitucionalSchema })
      if (!resultado.ok) return falha(paraErroDeConteudo('GET /institucional', resultado.erro))
      return paraInstitucional(resultado.valor)
    },

    // T-2103 · REQ-21-02, REQ-21-05: a landing page; o 404 (e só ele) vira `PaginaNaoEncontrada`.
    pagina: async (
      slug: Slug,
    ): Promise<Result<PaginaEmBlocos, PaginaNaoEncontrada | ErroDeConteudo>> => {
      const caminho = `/paginas/${slug.valor}`
      const resultado = await clienteHttp.obter(caminho, { schema: PaginaEmBlocosSchema })
      if (!resultado.ok) {
        if (resultado.erro.tipo === 'NaoEncontrado') return falha(paginaNaoEncontrada(slug.valor))
        return falha(paraErroDeConteudo(`GET ${caminho}`, resultado.erro))
      }
      return ok(paraPaginaEmBlocos(resultado.valor))
    },
  }
}
