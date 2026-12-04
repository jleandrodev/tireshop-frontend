import type { Dinheiro, Imagem } from '#layers/shared'

// T-1440, T-1441 · REQ-14-10, REQ-14-11 (docs/domain/conta.md, P12 e P13): o pedido como a conta o
// mostra. Todos os valores vêm prontos da API; aqui nada se soma.
export type SituacaoDoPedido =
  'aguardando_pagamento' | 'em_separacao' | 'em_transporte' | 'entregue' | 'cancelado'

const ROTULOS: Record<SituacaoDoPedido, string> = {
  aguardando_pagamento: 'Aguardando pagamento',
  em_separacao: 'Em separação',
  em_transporte: 'Em transporte',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
}

export function rotuloDaSituacao(situacao: SituacaoDoPedido): string {
  return ROTULOS[situacao]
}

export function emAndamento(situacao: SituacaoDoPedido): boolean {
  return situacao !== 'entregue' && situacao !== 'cancelado'
}

export type TipoDeDocumento = 'nota_fiscal' | 'termo_garantia'

/** `url: null` é documento em preparação. */
export type DocumentoDoPedido = { readonly tipo: TipoDeDocumento; readonly url: string | null }

export function rotuloDoDocumento(tipo: TipoDeDocumento): string {
  return tipo === 'nota_fiscal' ? 'Nota Fiscal' : 'Termo de Garantia'
}

export type ItemDoPedido = {
  readonly produtoId: string
  readonly nome: string
  readonly medida: string
  readonly imagem: Imagem
  readonly quantidade: number
  readonly href: string | null
  readonly subtotal: Dinheiro
}

export type PedidoResumo = {
  readonly numero: string
  /** "AAAA-MM-DD". */
  readonly feitoEm: string
  readonly situacao: SituacaoDoPedido
  readonly total: Dinheiro
  readonly itens: readonly ItemDoPedido[]
  readonly previsaoDeEntrega: string | null
  readonly entregueEm: string | null
  readonly documentos: readonly DocumentoDoPedido[]
}

export type EtapaDoPedido = {
  readonly titulo: string
  readonly descricao: string
  readonly data: string | null
  readonly concluida: boolean
}

export type Pedido = PedidoResumo & {
  readonly etapas: readonly EtapaDoPedido[]
  readonly rastreio: {
    readonly transportadora: string
    readonly codigo: string
    readonly url: string | null
  } | null
  readonly entrega: {
    readonly tipo: 'endereco' | 'oficina'
    readonly nome: string
    readonly linhas: readonly string[]
  }
  readonly pagamento: {
    readonly forma: string
    readonly detalhe: string
    readonly produtos: Dinheiro
    readonly frete: Dinheiro
    readonly desconto: Dinheiro
    readonly total: Dinheiro
  }
}

export type FiltroDePedidos = 'todos' | 'andamento' | 'entregues'

export function filtroDaConsulta(valor: unknown): FiltroDePedidos {
  return valor === 'andamento' || valor === 'entregues' ? valor : 'todos'
}

export function filtrarPedidos<T extends { readonly situacao: SituacaoDoPedido }>(
  pedidos: readonly T[],
  filtro: FiltroDePedidos,
): readonly T[] {
  if (filtro === 'todos') return pedidos
  return pedidos.filter((pedido) =>
    filtro === 'entregues' ? pedido.situacao === 'entregue' : emAndamento(pedido.situacao),
  )
}

/** A etapa em que o pedido está: a última concluída. -1 quando nenhuma. */
export function etapaAtual(etapas: readonly EtapaDoPedido[]): number {
  return etapas.reduce((atual, etapa, indice) => (etapa.concluida ? indice : atual), -1)
}
