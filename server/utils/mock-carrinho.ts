import { randomUUID } from 'node:crypto'

// T-0606 · REQ-06-06 (docs/domain/carrinho.md): o único mock com estado — um carrinho por
// sessão, em memória (`SESSOES` é module-scope de propósito: os demais mock-*.ts são sem
// estado, mas o próprio requisito pede "em memória por sessão"; reiniciar o processo zera tudo).
export const NOME_DO_COOKIE_DE_SESSAO = 'ts_sessao'

export type ItemDeSessao = { readonly produtoId: string; readonly quantidade: number }

const SESSOES = new Map<string, ItemDeSessao[]>()

const QUANTIDADE_MINIMA = 1
const QUANTIDADE_MAXIMA = 8
const PARCELAS = 12

// `preco.aVista`/`preco.parcelado` lidos aqui; o resto do produto (nome, imagem, disponibilidade…)
// atravessa sem transformação, como `item.produto` da resposta — por isso `Record<string,
// unknown>`, não o `ProdutoBase` estreito de mock-catalogo.ts (que só cobre o que a listagem usa).
export type ProdutoDoMock = Record<string, unknown> & {
  readonly id: string
  readonly disponibilidade: string
  readonly preco: {
    readonly aVista: { readonly valor: { readonly centavos: number } }
    readonly parcelado: { readonly total: { readonly centavos: number } }
  } | null
}

export function obterOuCriarSessao(sessaoId: string | undefined): {
  readonly id: string
  readonly nova: boolean
} {
  if (sessaoId && SESSOES.has(sessaoId)) return { id: sessaoId, nova: false }
  const id = randomUUID()
  SESSOES.set(id, [])
  return { id, nova: true }
}

export function itensDaSessao(sessaoId: string): readonly ItemDeSessao[] {
  return SESSOES.get(sessaoId) ?? []
}

type Invalido = {
  readonly tipo: 'invalido'
  readonly campo: 'quantidade' | 'produtoId'
  readonly mensagem: string
}
type Ok = { readonly tipo: 'ok'; readonly itens: readonly ItemDeSessao[] }

export type ResultadoDeAdicionar = Ok | { readonly tipo: 'produto_nao_encontrado' } | Invalido
export type ResultadoDeAlterar = Ok | { readonly tipo: 'item_nao_encontrado' } | Invalido
export type ResultadoDeRemover = Ok | { readonly tipo: 'item_nao_encontrado' }

export function adicionarItem(
  sessaoId: string,
  produtoId: string,
  quantidade: number,
  produtos: readonly ProdutoDoMock[],
): ResultadoDeAdicionar {
  const produto = produtos.find((p) => p.id === produtoId)
  if (!produto) return { tipo: 'produto_nao_encontrado' }
  if (produto.disponibilidade !== 'em_estoque') {
    return { tipo: 'invalido', campo: 'produtoId', mensagem: 'Este produto está sem estoque.' }
  }

  const itens = itensDaSessao(sessaoId)
  const existente = itens.find((i) => i.produtoId === produtoId)
  const atual = existente?.quantidade ?? 0
  if (atual >= QUANTIDADE_MAXIMA) {
    return { tipo: 'invalido', campo: 'quantidade', mensagem: 'Quantidade acima do limite de 8.' }
  }

  const nova = Math.min(atual + quantidade, QUANTIDADE_MAXIMA)
  const novosItens = existente
    ? itens.map((i) => (i.produtoId === produtoId ? { ...i, quantidade: nova } : i))
    : [...itens, { produtoId, quantidade: nova }]
  SESSOES.set(sessaoId, novosItens)
  return { tipo: 'ok', itens: novosItens }
}

export function alterarQuantidade(
  sessaoId: string,
  produtoId: string,
  quantidade: number,
): ResultadoDeAlterar {
  const itens = itensDaSessao(sessaoId)
  if (!itens.some((i) => i.produtoId === produtoId)) return { tipo: 'item_nao_encontrado' }

  if (
    !Number.isInteger(quantidade) ||
    quantidade < QUANTIDADE_MINIMA ||
    quantidade > QUANTIDADE_MAXIMA
  ) {
    return {
      tipo: 'invalido',
      campo: 'quantidade',
      mensagem: 'Quantidade precisa ser um número inteiro de 1 a 8.',
    }
  }

  const novosItens = itens.map((i) => (i.produtoId === produtoId ? { ...i, quantidade } : i))
  SESSOES.set(sessaoId, novosItens)
  return { tipo: 'ok', itens: novosItens }
}

export function removerItem(sessaoId: string, produtoId: string): ResultadoDeRemover {
  const itens = itensDaSessao(sessaoId)
  if (!itens.some((i) => i.produtoId === produtoId)) return { tipo: 'item_nao_encontrado' }

  const novosItens = itens.filter((i) => i.produtoId !== produtoId)
  SESSOES.set(sessaoId, novosItens)
  return { tipo: 'ok', itens: novosItens }
}

// Os totais são calculados aqui (é o mock fazendo o papel do backend, REQ-06-06): à vista soma
// os subtotais; o parcelado soma o total parcelado de cada linha e divide pelas parcelas fixas
// (12, igual em toda fixture) — mesma conta que bate com `mocks/fixtures/carrinho.json`.
export function montarCarrinho(
  itens: readonly ItemDeSessao[],
  produtos: readonly ProdutoDoMock[],
): unknown {
  const linhas: unknown[] = []
  let aVistaCentavos = 0
  let parceladoTotalCentavos = 0
  let quantidadeTotal = 0

  for (const item of itens) {
    const produto = produtos.find((p) => p.id === item.produtoId)
    if (!produto?.preco) throw new Error(`produto ${item.produtoId} sem preço no mock`)

    const subtotalCentavos = produto.preco.aVista.valor.centavos * item.quantidade
    aVistaCentavos += subtotalCentavos
    parceladoTotalCentavos += produto.preco.parcelado.total.centavos * item.quantidade
    quantidadeTotal += item.quantidade

    linhas.push({
      produto,
      quantidade: item.quantidade,
      subtotalAVista: { centavos: subtotalCentavos, moeda: 'BRL' },
    })
  }

  return {
    itens: linhas,
    totais: {
      quantidade: quantidadeTotal,
      aVista: { centavos: aVistaCentavos, moeda: 'BRL' },
      parcelado: {
        total: { centavos: parceladoTotalCentavos, moeda: 'BRL' },
        parcelas: PARCELAS,
        valorParcela: { centavos: Math.round(parceladoTotalCentavos / PARCELAS), moeda: 'BRL' },
      },
    },
  }
}

export type ProblemaDeNaoEncontrado = {
  readonly type: string
  readonly title: string
  readonly status: 404
  readonly detail: string
  readonly instance: string
}

export type ProblemaDeValidacao = {
  readonly type: string
  readonly title: string
  readonly status: 422
  readonly detail: string
  readonly erros: ReadonlyArray<{ readonly campo: string; readonly mensagem: string }>
}

export function problemaNaoEncontrado(
  title: string,
  detail: string,
  instancia: string,
): ProblemaDeNaoEncontrado {
  return {
    type: 'https://api.tireshop.com.br/erros/nao-encontrado',
    title,
    status: 404,
    instance: instancia,
    detail,
  }
}

export function problemaDeValidacao(
  campo: 'quantidade' | 'produtoId',
  mensagem: string,
): ProblemaDeValidacao {
  return {
    type: 'https://api.tireshop.com.br/erros/validacao',
    title: 'Dados inválidos',
    status: 422,
    detail: 'Confira os campos destacados.',
    erros: [{ campo, mensagem }],
  }
}
