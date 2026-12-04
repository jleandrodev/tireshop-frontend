// T-1703 · REQ-17-03 (RF-29, docs/tracking.md): os eventos que o site mede e a porta que os
// recebe. Os nomes e os campos de comércio são os do GA4. Nenhum evento tem campo para dado de uma
// pessoa (nome, e-mail, telefone, CEP, CPF, número de pedido).
export const MOEDA = 'BRL'

export type ItemMedido = {
  readonly item_id: string
  readonly item_name: string
  readonly item_brand?: string
  readonly item_category?: string
  /** Em reais. */
  readonly price?: number
  readonly quantity?: number
}

export type DadosDoItem = {
  readonly id: string
  readonly nome: string
  readonly marca?: string
  readonly categoria?: string
  readonly precoEmCentavos?: number
  readonly quantidade?: number
}

export function itemMedido(dados: DadosDoItem): ItemMedido {
  return {
    item_id: dados.id,
    item_name: dados.nome,
    ...(dados.marca ? { item_brand: dados.marca } : {}),
    ...(dados.categoria ? { item_category: dados.categoria } : {}),
    ...(dados.precoEmCentavos === undefined ? {} : { price: dados.precoEmCentavos / 100 }),
    ...(dados.quantidade === undefined ? {} : { quantity: dados.quantidade }),
  }
}

export type Comercio = {
  readonly currency: typeof MOEDA
  readonly value: number
  readonly items: readonly ItemMedido[]
}

export function comercio(itens: readonly ItemMedido[]): Comercio {
  const centavos = itens.reduce(
    (total, item) => total + Math.round((item.price ?? 0) * 100) * (item.quantity ?? 1),
    0,
  )
  return { currency: MOEDA, value: centavos / 100, items: itens }
}

export type Formulario = 'contato' | 'newsletter' | 'avise_me'

export type EventoDeMedicao =
  | {
      readonly nome: 'page_view'
      readonly page_location: string
      readonly page_path: string
      readonly page_title: string
    }
  | {
      readonly nome: 'view_item_list' | 'select_item'
      readonly ecommerce: {
        readonly item_list_name: string
        readonly items: readonly ItemMedido[]
      }
    }
  | {
      readonly nome:
        'view_item' | 'add_to_cart' | 'remove_from_cart' | 'view_cart' | 'begin_checkout'
      readonly ecommerce: Comercio
    }
  | {
      readonly nome: 'view_promotion' | 'select_promotion'
      readonly ecommerce: { readonly promotion_id: string; readonly promotion_name: string }
    }
  | { readonly nome: 'search'; readonly search_term: string }
  | { readonly nome: 'generate_lead'; readonly formulario: Formulario }
  | { readonly nome: 'login' | 'sign_up'; readonly method: 'email' }
  | {
      readonly nome: 'clique_whatsapp' | 'clique_telefone' | 'clique_rede'
      readonly destino: string
    }
  | { readonly nome: 'view_article'; readonly artigo: string; readonly categoria: string }
  | { readonly nome: 'avaliacao_enviada'; readonly artigo: string; readonly nota: number }

export type Medidor = {
  registrar(evento: EventoDeMedicao): void
}

export const MEDIDOR_NULO: Medidor = { registrar: () => {} }
