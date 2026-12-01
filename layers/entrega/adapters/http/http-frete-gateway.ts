import { erroDeContrato, falha, type ClienteHttp, type ErroDoKernel } from '#layers/shared'
import type { ErroDeEntrega, FreteGateway } from '../../domain/portas'
import { paraPedidoDeSimulacaoDTO, paraSimulacaoDeFrete } from './frete.mapper'
import { SimulacaoDeFreteSchema } from './frete.schema'

// T-0411 · REQ-04-09 (ADR 0003, ADR 0010): a única porta de saída HTTP do contexto Entrega. 422
// com `erros[].campo = "cep"` é o CEP que o servidor não atende — vira `CepNaoAtendido`, com a
// mensagem dele para a tela mostrar abaixo do campo. Qualquer outro 4xx é resposta fora do que o
// contrato prevê para este endpoint.
const ENDPOINT = 'POST /frete/simulacoes'

function paraErroDeEntrega(erro: ErroDoKernel): ErroDeEntrega {
  if (erro.tipo === 'ErroDeRede' || erro.tipo === 'ErroDeContrato') return erro
  if (erro.tipo === 'ErroDeValidacao') {
    const doCep = erro.campos.find((campo) => campo.campo === 'cep')
    if (doCep) return { tipo: 'CepNaoAtendido', mensagem: doCep.mensagem }
  }
  return erroDeContrato(ENDPOINT, '', `resposta inesperada do servidor: ${erro.tipo}`)
}

export function criarHttpFreteGateway(clienteHttp: ClienteHttp): FreteGateway {
  return {
    simular: async (pedido) => {
      const resultado = await clienteHttp.enviar(
        'POST',
        '/frete/simulacoes',
        paraPedidoDeSimulacaoDTO(pedido),
        { schema: SimulacaoDeFreteSchema },
      )
      if (!resultado.ok) return falha(paraErroDeEntrega(resultado.erro))
      return paraSimulacaoDeFrete(resultado.valor, pedido.tipo)
    },
  }
}
