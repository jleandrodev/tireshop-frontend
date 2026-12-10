import {
  erroDeContrato,
  falha,
  mapear,
  type ClienteHttp,
  type Consulta,
  type ErroDoKernel,
  type NaoEncontrado,
  type Result,
  type SchemaComSafeParse,
} from '#layers/shared'
import type { BlogRepository, ErroDoBlog } from '../../domain/portas'
import {
  paraArtigo,
  paraAutor,
  paraAutores,
  paraCategoriaDoBlog,
  paraCategoriaResumida,
  paraPaginaDeArtigos,
  paraPaginaDoBlog,
} from './blog.mapper'
import {
  ArtigoSchema,
  AutoresSchema,
  AutorSchema,
  CategoriaDoBlogSchema,
  CategoriasDoBlogSchema,
  PaginaDeArtigosSchema,
  PaginaDoBlogSchema,
  SitemapDoBlogSchema,
} from './blog.schema'

// T-2007: 9, três fileiras de 3 na grade da categoria e do autor (eram 6).
export const ARTIGOS_POR_PAGINA = 9

function paraErroDoBlog(endpoint: string, erro: ErroDoKernel): ErroDoBlog {
  if (erro.tipo === 'ErroDeRede' || erro.tipo === 'ErroDeContrato') return erro
  return erroDeContrato(endpoint, '', `resposta inesperada do servidor: ${erro.tipo}`)
}

// T-1610 · REQ-16-01 (ADR 0003): o `BlogRepository` por HTTP. O 404 só vale onde há slug.
export function criarHttpBlogRepository(clienteHttp: ClienteHttp): BlogRepository {
  async function obter<D>(
    caminho: string,
    schema: SchemaComSafeParse<D>,
    consulta?: Consulta,
  ): Promise<Result<D, ErroDoBlog>> {
    const resultado = await clienteHttp.obter(caminho, { schema, consulta })
    return resultado.ok ? resultado : falha(paraErroDoBlog(`GET ${caminho}`, resultado.erro))
  }

  async function obterUm<D>(
    caminho: string,
    schema: SchemaComSafeParse<D>,
  ): Promise<Result<D, NaoEncontrado | ErroDoBlog>> {
    const resultado = await clienteHttp.obter(caminho, { schema })
    if (resultado.ok) return resultado
    if (resultado.erro.tipo === 'NaoEncontrado') return falha(resultado.erro)
    return falha(paraErroDoBlog(`GET ${caminho}`, resultado.erro))
  }

  return {
    pagina: async () => {
      const lido = await obter('/blog', PaginaDoBlogSchema)
      return lido.ok ? paraPaginaDoBlog('GET /blog', lido.valor) : lido
    },
    artigos: async (filtro) => {
      const lido = await obter('/blog/artigos', PaginaDeArtigosSchema, {
        categoria: filtro.categoria,
        autor: filtro.autor,
        busca: filtro.busca,
        pagina: filtro.pagina,
        porPagina: ARTIGOS_POR_PAGINA,
      })
      return lido.ok ? paraPaginaDeArtigos('GET /blog/artigos', lido.valor) : lido
    },
    artigo: async (slug) => {
      const caminho = `/blog/artigos/${slug.valor}`
      const lido = await obterUm(caminho, ArtigoSchema)
      return lido.ok ? paraArtigo(`GET ${caminho}`, lido.valor) : lido
    },
    categorias: async () => {
      const lido = await obter('/blog/categorias', CategoriasDoBlogSchema)
      return mapear(lido, (dto) => dto.itens.map(paraCategoriaResumida))
    },
    categoria: async (slug) => {
      const caminho = `/blog/categorias/${slug.valor}`
      const lido = await obterUm(caminho, CategoriaDoBlogSchema)
      return lido.ok ? paraCategoriaDoBlog(`GET ${caminho}`, lido.valor) : lido
    },
    autores: async () => {
      const lido = await obter('/blog/autores', AutoresSchema)
      return lido.ok ? paraAutores('GET /blog/autores', lido.valor.itens) : lido
    },
    autor: async (slug) => {
      const caminho = `/blog/autores/${slug.valor}`
      const lido = await obterUm(caminho, AutorSchema)
      return lido.ok ? paraAutor(`GET ${caminho}`, lido.valor, 'autor') : lido
    },
    sitemap: async () => {
      const lido = await obter('/blog/sitemap', SitemapDoBlogSchema)
      return mapear(lido, (dto) => dto.itens)
    },
  }
}
