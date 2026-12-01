import {
  Dinheiro,
  erroDeContrato,
  falha,
  ok,
  type ErroDeContrato,
  type Result,
} from '#layers/shared'
import type { PedidoDeSimulacao } from '../../domain/portas'
import { PrazoEntrega } from '../../domain/prazo-entrega'
import { SimulacaoDeFrete, type Frete } from '../../domain/simulacao-de-frete'
import type { PedidoDeSimulacaoDTO, SimulacaoDeFreteDTO } from './frete.schema'

// T-0411 · REQ-04-09: funções puras entre o domínio e o DTO de `POST /frete/simulacoes`. O CEP
// sai daqui só com os dígitos (o contrato pede 8, sem traço).
const ENDPOINT = 'POST /frete/simulacoes'

export function paraPedidoDeSimulacaoDTO(pedido: PedidoDeSimulacao): PedidoDeSimulacaoDTO {
  return {
    cep: pedido.cep.digitos,
    itens: pedido.itens.map((item) => ({ produtoId: item.produtoId, quantidade: item.quantidade })),
    tipo: pedido.tipo,
  }
}

function paraFrete(dto: SimulacaoDeFreteDTO['frete']): Result<Frete, ErroDeContrato> {
  if (dto.tipo !== 'valor') return ok(dto.tipo)
  if (!dto.valor) return falha(erroDeContrato(ENDPOINT, 'frete.valor', 'frete "valor" sem valor'))
  const valor = Dinheiro.deCentavos(dto.valor.centavos, dto.valor.moeda)
  return valor.ok ? valor : falha(erroDeContrato(ENDPOINT, 'frete.valor', valor.erro.motivo))
}

export function paraSimulacaoDeFrete(
  dto: SimulacaoDeFreteDTO,
  tipo: PedidoDeSimulacao['tipo'],
): Result<SimulacaoDeFrete, ErroDeContrato> {
  const prazo = PrazoEntrega.de(dto.prazo.minimoDiasUteis, dto.prazo.maximoDiasUteis)
  if (!prazo.ok) return falha(erroDeContrato(ENDPOINT, 'prazo', prazo.erro.motivo))

  const frete = paraFrete(dto.frete)
  if (!frete.ok) return frete

  return ok(
    SimulacaoDeFrete.de({ prazo: prazo.valor, frete: frete.valor, tipo, mensagem: dto.mensagem }),
  )
}
