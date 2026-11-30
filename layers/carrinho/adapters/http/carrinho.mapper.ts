import { lerProdutoResumo } from '#layers/catalogo'
import {
  Dinheiro,
  erroDeContrato,
  falha,
  ok,
  type ErroDeContrato,
  type Result,
} from '#layers/shared'
import { Carrinho, type ItemCarrinho, type Totais } from '../../domain/carrinho'
import type { CarrinhoDTO } from './carrinho.schema'

// T-0604 · REQ-06-04, REQ-06-05 (docs/api/openapi.yaml, Carrinho): traduz o DTO pro agregado —
// não recalcula nenhum total, só traduz `centavos`/`moeda` pra `Dinheiro` (ADR 0010, RNF-07).
const ENDPOINT = 'GET /carrinho'

function paraDinheiro(
  dto: { centavos: number; moeda: string },
  caminho: string,
): Result<Dinheiro, ErroDeContrato> {
  const resultado = Dinheiro.deCentavos(dto.centavos, dto.moeda)
  if (!resultado.ok) return falha(erroDeContrato(ENDPOINT, caminho, resultado.erro.motivo))
  return resultado
}

function paraItem(
  dto: CarrinhoDTO['itens'][number],
  caminho: string,
): Result<ItemCarrinho, ErroDeContrato> {
  const produto = lerProdutoResumo(dto.produto)
  if (!produto.ok) return produto

  const subtotalAVista = paraDinheiro(dto.subtotalAVista, `${caminho}.subtotalAVista`)
  if (!subtotalAVista.ok) return subtotalAVista

  return ok({
    produto: produto.valor,
    quantidade: dto.quantidade,
    subtotalAVista: subtotalAVista.valor,
  })
}

function paraTotais(dto: CarrinhoDTO['totais']): Result<Totais, ErroDeContrato> {
  const aVista = paraDinheiro(dto.aVista, 'totais.aVista')
  if (!aVista.ok) return aVista

  const total = paraDinheiro(dto.parcelado.total, 'totais.parcelado.total')
  if (!total.ok) return total
  const valorParcela = paraDinheiro(dto.parcelado.valorParcela, 'totais.parcelado.valorParcela')
  if (!valorParcela.ok) return valorParcela

  return ok({
    aVista: aVista.valor,
    parcelado: {
      total: total.valor,
      parcelas: dto.parcelado.parcelas,
      valorParcela: valorParcela.valor,
    },
    quantidade: dto.quantidade,
  })
}

export function paraCarrinho(dto: CarrinhoDTO): Result<Carrinho, ErroDeContrato> {
  const itens: ItemCarrinho[] = []
  for (const [indice, itemDto] of dto.itens.entries()) {
    const item = paraItem(itemDto, `itens.${indice}`)
    if (!item.ok) return item
    itens.push(item.valor)
  }

  const totais = paraTotais(dto.totais)
  if (!totais.ok) return totais

  return ok(Carrinho.de(itens, totais.valor))
}
