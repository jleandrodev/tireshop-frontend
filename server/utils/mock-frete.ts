// T-0414 · REQ-04-09: a regra ilustrativa de frete do protótipo, isolada e pura (o frete de
// verdade vem do TI). Região pelo prefixo do CEP: 80 ou mais é Sul (2 a 4 dias úteis); até 39,
// Sudeste (3 a 5); o resto, 6 a 10. Frete grátis quando o selo do produto cobre a região e o
// total à vista dos itens chega ao valor mínimo do selo; senão, "a calcular".
import { encontrarProduto } from './mock-catalogo'

export type ProdutoDoFrete = {
  readonly id: string
  readonly preco: { readonly aVista: { readonly valor: { readonly centavos: number } } } | null
  readonly freteGratis: {
    readonly regiao: string
    readonly valorMinimo: { readonly centavos: number }
  } | null
}

export type PedidoDoFrete = {
  readonly cep?: unknown
  readonly itens?: unknown
  readonly tipo?: unknown
}

type ErroDeCampo = { readonly campo: string; readonly mensagem: string }

export type ResultadoDoFrete =
  | { readonly tipo: 'invalido'; readonly erros: readonly ErroDeCampo[] }
  | {
      readonly tipo: 'ok'
      readonly corpo: {
        prazo: { minimoDiasUteis: number; maximoDiasUteis: number }
        frete: { tipo: 'gratis' | 'a_calcular'; valor: null }
        mensagem: string
        ilustrativo: true
      }
    }

const CEP_NAO_ATENDIDO = '00000000'

type Regiao = { nome: string; minimo: number; maximo: number }

function regiaoDoCep(cep: string): Regiao {
  const prefixo = Number(cep.slice(0, 2))
  if (prefixo >= 80) return { nome: 'Sul', minimo: 2, maximo: 4 }
  if (prefixo <= 39) return { nome: 'Sudeste', minimo: 3, maximo: 5 }
  return { nome: 'Outras', minimo: 6, maximo: 10 }
}

function seloCobre(regiaoDoSelo: string, regiao: string): boolean {
  if (regiaoDoSelo === 'todo o Brasil') return true
  return regiaoDoSelo
    .split(/,| e /)
    .map((parte) => parte.trim())
    .includes(regiao)
}

function itensValidos(itens: unknown): { produtoId: string; quantidade: number }[] | undefined {
  if (!Array.isArray(itens) || itens.length === 0) return undefined
  const lista: { produtoId: string; quantidade: number }[] = []
  for (const item of itens as { produtoId?: unknown; quantidade?: unknown }[]) {
    const { produtoId, quantidade } = item ?? {}
    if (typeof produtoId !== 'string') return undefined
    if (typeof quantidade !== 'number' || !Number.isInteger(quantidade)) return undefined
    if (quantidade < 1 || quantidade > 8) return undefined
    lista.push({ produtoId, quantidade })
  }
  return lista
}

export function simularFreteDoMock(
  pedido: PedidoDoFrete,
  produtos: readonly ProdutoDoFrete[],
): ResultadoDoFrete {
  const cep = typeof pedido.cep === 'string' ? pedido.cep : ''
  if (!/^\d{8}$/.test(cep)) {
    return {
      tipo: 'invalido',
      erros: [{ campo: 'cep', mensagem: 'Digite o CEP completo, com 8 números.' }],
    }
  }
  if (cep === CEP_NAO_ATENDIDO) {
    return {
      tipo: 'invalido',
      erros: [{ campo: 'cep', mensagem: 'Ainda não entregamos neste CEP. Confira o número.' }],
    }
  }

  const itens = itensValidos(pedido.itens)
  const tipo =
    pedido.tipo === 'oficina' ? 'oficina' : pedido.tipo === 'endereco' ? 'endereco' : null
  if (!itens || !tipo) {
    return {
      tipo: 'invalido',
      erros: [{ campo: 'itens', mensagem: 'Itens ou tipo de entrega inválidos.' }],
    }
  }

  const regiao = regiaoDoCep(cep)
  let total = 0
  let seloCobreTodos = true
  let minimo = 0
  for (const item of itens) {
    const produto = encontrarProduto(produtos, item.produtoId)
    if (!produto || !produto.preco) {
      return {
        tipo: 'invalido',
        erros: [{ campo: 'itens', mensagem: `Produto indisponível: ${item.produtoId}.` }],
      }
    }
    total += produto.preco.aVista.valor.centavos * item.quantidade
    const selo = produto.freteGratis
    if (!selo || !seloCobre(selo.regiao, regiao.nome)) seloCobreTodos = false
    else minimo = Math.max(minimo, selo.valorMinimo.centavos)
  }
  // O mínimo do selo vale para o total do pedido, não item a item.
  const gratis = seloCobreTodos && total >= minimo

  const prazo =
    regiao.minimo === regiao.maximo
      ? `Chega em ${regiao.minimo} dias úteis`
      : `Chega em ${regiao.minimo} a ${regiao.maximo} dias úteis`
  const onde = tipo === 'oficina' ? ' na oficina conveniada' : ''
  const frete = gratis ? 'Frete grátis' : 'Frete calculado no carrinho'

  return {
    tipo: 'ok',
    corpo: {
      prazo: { minimoDiasUteis: regiao.minimo, maximoDiasUteis: regiao.maximo },
      frete: { tipo: gratis ? 'gratis' : 'a_calcular', valor: null },
      mensagem: `${prazo}${onde} · ${frete}`,
      ilustrativo: true,
    },
  }
}
