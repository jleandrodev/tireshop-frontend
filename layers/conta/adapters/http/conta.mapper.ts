import {
  Dinheiro,
  Imagem,
  erroDeContrato,
  falha,
  ok,
  rotas,
  type ErroDeContrato,
  type Result,
} from '#layers/shared'
import type { ItemDoPedido, Pedido, PedidoResumo } from '../../domain/pedido'
import type { PedidoDTO, PedidoResumoDTO } from './conta.schema'

// T-1440, T-1441 · REQ-14-10, REQ-14-11: do JSON da API para o pedido do domínio. Dinheiro e
// imagem inválidos viram `ErroDeContrato`; a URL do produto sai de `rotas.*` (ADR 0008).
class ForaDoContrato {
  constructor(readonly erro: ErroDeContrato) {}
}

function dinheiro(dto: { centavos: number; moeda: string }, endpoint: string, caminho: string) {
  const valor = Dinheiro.deCentavos(dto.centavos, dto.moeda)
  if (!valor.ok) throw new ForaDoContrato(erroDeContrato(endpoint, caminho, valor.erro.motivo))
  return valor.valor
}

function item(dto: PedidoResumoDTO['itens'][number], endpoint: string): ItemDoPedido {
  const imagem = Imagem.de(dto.imagem)
  if (!imagem.ok) {
    throw new ForaDoContrato(erroDeContrato(endpoint, 'itens.imagem', 'imagem inválida'))
  }
  return {
    produtoId: dto.produtoId,
    nome: dto.nome,
    medida: dto.medida,
    imagem: imagem.valor,
    quantidade: dto.quantidade,
    href: dto.slug ? rotas.produto({ id: dto.produtoId, slug: dto.slug }) : null,
    subtotal: dinheiro(dto.subtotal, endpoint, 'itens.subtotal'),
  }
}

function resumo(dto: PedidoResumoDTO, endpoint: string): PedidoResumo {
  return {
    numero: dto.numero,
    feitoEm: dto.feitoEm,
    situacao: dto.situacao,
    total: dinheiro(dto.total, endpoint, 'total'),
    itens: dto.itens.map((linha) => item(linha, endpoint)),
    previsaoDeEntrega: dto.previsaoDeEntrega,
    entregueEm: dto.entregueEm,
    documentos: dto.documentos,
  }
}

function proteger<T>(montar: () => T): Result<T, ErroDeContrato> {
  try {
    return ok(montar())
  } catch (erro) {
    if (erro instanceof ForaDoContrato) return falha(erro.erro)
    throw erro
  }
}

export function paraPedidos(dto: {
  itens: readonly PedidoResumoDTO[]
}): Result<readonly PedidoResumo[], ErroDeContrato> {
  return proteger(() => dto.itens.map((pedido) => resumo(pedido, 'GET /conta/pedidos')))
}

export function paraPedido(dto: PedidoDTO): Result<Pedido, ErroDeContrato> {
  const endpoint = 'GET /conta/pedidos/{numero}'
  return proteger(() => ({
    ...resumo(dto, endpoint),
    etapas: dto.etapas,
    rastreio: dto.rastreio,
    entrega: dto.entrega,
    pagamento: {
      forma: dto.pagamento.forma,
      detalhe: dto.pagamento.detalhe,
      produtos: dinheiro(dto.pagamento.produtos, endpoint, 'pagamento.produtos'),
      frete: dinheiro(dto.pagamento.frete, endpoint, 'pagamento.frete'),
      desconto: dinheiro(dto.pagamento.desconto, endpoint, 'pagamento.desconto'),
      total: dinheiro(dto.pagamento.total, endpoint, 'pagamento.total'),
    },
  }))
}
