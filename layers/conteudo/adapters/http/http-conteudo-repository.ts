import { erroDeContrato, type ClienteHttp, type ErroDoKernel, type Result } from '#layers/shared'
import type { PaginaInicial } from '../../domain/pagina-inicial'
import type { ConteudoRepository, ErroDeConteudo } from '../../domain/portas'
import { paraPaginaInicial } from './pagina-inicial.mapper'
import { PaginaInicialSchema } from './pagina-inicial.schema'

const ENDPOINT = 'GET /home'

// Mesmo padrão de http-navegacao-repository.ts: `/home` é um recurso só, sem parâmetro — 404 e
// 422 do ErroDoKernel viram ErroDeContrato (resposta que não é a esperada).
function paraErroDeConteudo(erro: ErroDoKernel): ErroDeConteudo {
  if (erro.tipo === 'ErroDeRede' || erro.tipo === 'ErroDeContrato') return erro
  return erroDeContrato(ENDPOINT, '', `resposta inesperada do servidor: ${erro.tipo}`)
}

// T-0903 · REQ-09-01, REQ-09-17 (ADR 0003): `ConteudoRepository` por HTTP. Políticas e
// institucional (módulos 10 e 11) entram aqui quando as tasks deles chegarem.
export function criarHttpConteudoRepository(clienteHttp: ClienteHttp): ConteudoRepository {
  return {
    paginaInicial: async (): Promise<Result<PaginaInicial, ErroDeConteudo>> => {
      const resultado = await clienteHttp.obter('/home', { schema: PaginaInicialSchema })
      if (!resultado.ok) return { ok: false, erro: paraErroDeConteudo(resultado.erro) }
      return paraPaginaInicial(resultado.valor)
    },
  }
}
