import { erroDeContrato, type ClienteHttp } from '#layers/shared'
import { paraCategoria } from './categoria.mapper'
import { CategoriaSchema } from './categoria.schema'
import type { CategoriaRepository } from '../../domain/portas'

const ENDPOINT = 'GET /categorias/{slug}'

// T-0310 · REQ-03-01, REQ-03-16 (ADR 0003): a porta de saída que fala HTTP para `obter`. 404 do
// `ClienteHttp` vira `CategoriaNaoEncontrada`, com o slug pedido (não o título genérico do
// kernel) — quem chamou já sabe qual slug pediu.
export function criarHttpCategoriaRepository(clienteHttp: ClienteHttp): CategoriaRepository {
  return {
    obter: async (slug) => {
      const resultado = await clienteHttp.obter(`/categorias/${slug.valor}`, {
        schema: CategoriaSchema,
      })
      if (!resultado.ok) {
        if (resultado.erro.tipo === 'NaoEncontrado') {
          return { ok: false, erro: { tipo: 'CategoriaNaoEncontrada', slug: slug.valor } }
        }
        if (resultado.erro.tipo === 'ErroDeRede' || resultado.erro.tipo === 'ErroDeContrato') {
          return { ok: false, erro: resultado.erro }
        }
        return {
          ok: false,
          erro: erroDeContrato(
            ENDPOINT,
            '',
            `resposta inesperada do servidor: ${resultado.erro.tipo}`,
          ),
        }
      }
      return paraCategoria(resultado.valor)
    },
  }
}
