import { erroDeContrato, falha, type ClienteHttp, type ErroDoKernel } from '#layers/shared'
import type { ErroDeCatalogo } from '../../domain/portas'
import type { BuscaPneuGateway } from '../../domain/portas'
import { paraOpcoesDeMedida, paraOpcoesDeVeiculo } from './busca.mapper'
import { OpcoesDeMedidaSchema, OpcoesDeVeiculoSchema } from './busca.schema'

const ENDPOINT_MEDIDAS = 'GET /busca/medidas'
const ENDPOINT_VEICULOS = 'GET /busca/veiculos'

/** `/busca/*` nunca devolve 404/422 — só ErroDeRede/ErroDeContrato (ErroDeCatalogo) fazem
 *  sentido aqui; qualquer outra coisa do kernel vira ErroDeContrato (nunca deveria acontecer). */
function paraErroDeCatalogo(erro: ErroDoKernel, endpoint: string): ErroDeCatalogo {
  if (erro.tipo === 'ErroDeRede' || erro.tipo === 'ErroDeContrato') return erro
  return erroDeContrato(endpoint, '', `resposta inesperada do servidor: ${erro.tipo}`)
}

// T-0505 · REQ-05-13 (contrato em proposta, na parte de veículos): a porta de saída que fala
// HTTP para `BuscaPneuGateway`.
export function criarHttpBuscaPneuGateway(clienteHttp: ClienteHttp): BuscaPneuGateway {
  return {
    obterOpcoesDeMedida: async () => {
      const resultado = await clienteHttp.obter('/busca/medidas', { schema: OpcoesDeMedidaSchema })
      if (!resultado.ok) return falha(paraErroDeCatalogo(resultado.erro, ENDPOINT_MEDIDAS))
      return { ok: true, valor: paraOpcoesDeMedida(resultado.valor) }
    },
    obterVeiculos: async (filtro) => {
      const resultado = await clienteHttp.obter('/busca/veiculos', {
        consulta: { fabricante: filtro?.fabricante, modelo: filtro?.modelo },
        schema: OpcoesDeVeiculoSchema,
      })
      if (!resultado.ok) return falha(paraErroDeCatalogo(resultado.erro, ENDPOINT_VEICULOS))
      return paraOpcoesDeVeiculo(resultado.valor)
    },
  }
}
