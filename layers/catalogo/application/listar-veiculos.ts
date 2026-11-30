import { falha, type Result } from '#layers/shared'
import type { FiltroDeVeiculo, OpcoesDeVeiculo } from '../domain/opcoes-de-veiculo'
import type { BuscaPneuGateway, ErroDeCatalogo } from '../domain/portas'

// T-0503 · REQ-05-13: a cascata não deixa pular etapa — pedir um modelo sem dizer o fabricante
// não tem como responder (o mesmo modelo existe em fabricantes diferentes), por isso nem chama
// a porta.
export type FiltroDeVeiculoInvalido = {
  readonly tipo: 'FiltroDeVeiculoInvalido'
  readonly motivo: string
}

export function listarVeiculos(
  gateway: BuscaPneuGateway,
  filtro?: FiltroDeVeiculo,
): Promise<Result<OpcoesDeVeiculo, ErroDeCatalogo | FiltroDeVeiculoInvalido>> {
  if (filtro?.modelo && !filtro.fabricante) {
    return Promise.resolve(
      falha({ tipo: 'FiltroDeVeiculoInvalido', motivo: 'modelo exige fabricante' }),
    )
  }
  return gateway.obterVeiculos(filtro)
}
