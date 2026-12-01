import { erroDeValidacao, falha, type ErroDeValidacao, type Result } from '#layers/shared'
import { Cep, type CepInvalido } from '../domain/cep'
import type { ErroDeEntrega, FreteGateway } from '../domain/portas'
import type { SimulacaoDeFrete, TipoDeEntrega } from '../domain/simulacao-de-frete'

// T-0407 · REQ-04-09 (docs/domain/entrega.md, RNF-08): valida antes de chamar a porta — CEP
// incompleto e quantidade fora do contrato (1 a 8, `PedidoDeSimulacao` no openapi.yaml) nunca
// geram tráfego. O CEP não é guardado em lugar nenhum: vive só nesta chamada.
export const QUANTIDADE_MINIMA_DA_SIMULACAO = 1
export const QUANTIDADE_MAXIMA_DA_SIMULACAO = 8

export type EntradaDaSimulacao = {
  readonly cep: string
  readonly produtoId: string
  readonly quantidade: number
  readonly tipo: TipoDeEntrega
}

export type ErroDaSimulacao = CepInvalido | ErroDeValidacao | ErroDeEntrega

export async function simularFrete(
  gateway: FreteGateway,
  entrada: EntradaDaSimulacao,
): Promise<Result<SimulacaoDeFrete, ErroDaSimulacao>> {
  const cep = Cep.criar(entrada.cep)
  if (!cep.ok) return cep

  const { quantidade } = entrada
  if (
    !Number.isInteger(quantidade) ||
    quantidade < QUANTIDADE_MINIMA_DA_SIMULACAO ||
    quantidade > QUANTIDADE_MAXIMA_DA_SIMULACAO
  ) {
    return falha(
      erroDeValidacao([
        {
          campo: 'quantidade',
          mensagem: `A quantidade vai de ${QUANTIDADE_MINIMA_DA_SIMULACAO} a ${QUANTIDADE_MAXIMA_DA_SIMULACAO}.`,
        },
      ]),
    )
  }

  return gateway.simular({
    cep: cep.valor,
    itens: [{ produtoId: entrada.produtoId, quantidade }],
    tipo: entrada.tipo,
  })
}
