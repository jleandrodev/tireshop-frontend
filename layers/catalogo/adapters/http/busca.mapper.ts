import { erroDeContrato, falha, ok, type ErroDeContrato, type Result } from '#layers/shared'
import { Medida } from '../../domain/medida'
import { OpcoesDeMedida } from '../../domain/opcoes-de-medida'
import type { OpcoesDeVeiculo, VersaoDeVeiculo } from '../../domain/opcoes-de-veiculo'
import type { OpcoesDeMedidaDTO, OpcoesDeVeiculoDTO } from './busca.schema'

// T-0505 · REQ-05-13: traduz o DTO pro modelo do contexto. O DTO não sai de adapters/.
const ENDPOINT_VEICULOS = 'GET /busca/veiculos'

export function paraOpcoesDeMedida(dto: OpcoesDeMedidaDTO): OpcoesDeMedida {
  return OpcoesDeMedida.de(dto)
}

export function paraOpcoesDeVeiculo(
  dto: OpcoesDeVeiculoDTO,
): Result<OpcoesDeVeiculo, ErroDeContrato> {
  let versoes: VersaoDeVeiculo[] | undefined
  if (dto.versoes) {
    versoes = []
    for (const versao of dto.versoes) {
      const medidas: Medida[] = []
      for (const medidaDto of versao.medidas) {
        const medida = Medida.de({
          largura: medidaDto.largura,
          altura: medidaDto.altura,
          aro: medidaDto.aro,
        })
        if (!medida.ok) {
          return falha(erroDeContrato(ENDPOINT_VEICULOS, 'versoes.medidas', medida.erro.motivo))
        }
        medidas.push(medida.valor)
      }
      versoes.push({ versao: versao.versao, ano: versao.ano, medidas })
    }
  }

  return ok({
    fabricantes: dto.fabricantes,
    modelos: dto.modelos,
    versoes,
    aviso: dto.aviso,
    ilustrativo: dto.ilustrativo,
  })
}
