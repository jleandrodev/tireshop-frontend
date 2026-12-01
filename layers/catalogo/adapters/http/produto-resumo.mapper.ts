import {
  Dinheiro,
  Imagem,
  erroDeContrato,
  falha,
  ok,
  type ErroDeContrato,
  type Result,
} from '#layers/shared'
import { Preco } from '../../domain/preco'
import type { ProdutoResumo, SeloFrete } from '../../domain/produto-resumo'
import type { ProdutoResumoDTO } from './produto-resumo.schema'

// T-0308/T-0313 · REQ-03-03, REQ-03-04 (docs/api/openapi.yaml): traduz o DTO pro modelo do
// contexto. O DTO não sai de adapters/ — quem chama este mapper só vê `ProdutoResumo`. `marca`
// e os demais campos de exibição que nenhuma tela ainda usa entram quando precisarem.
const ENDPOINT = 'GET /produtos'

function paraImagem(dto: ProdutoResumoDTO['imagem']): Result<Imagem, ErroDeContrato> {
  const resultado = Imagem.de(dto)
  if (!resultado.ok) return falha(erroDeContrato(ENDPOINT, 'imagem', resultado.erro.motivo))
  return resultado
}

function paraDinheiro(
  dto: { centavos: number; moeda: string },
  caminho: string,
): Result<Dinheiro, ErroDeContrato> {
  const resultado = Dinheiro.deCentavos(dto.centavos, dto.moeda)
  if (!resultado.ok) return falha(erroDeContrato(ENDPOINT, caminho, resultado.erro.motivo))
  return resultado
}

function paraPreco(
  dto: ProdutoResumoDTO['preco'],
  caminho: string,
): Result<Preco | undefined, ErroDeContrato> {
  if (!dto) return ok(undefined)

  const total = paraDinheiro(dto.parcelado.total, `${caminho}.parcelado.total`)
  if (!total.ok) return total
  const valorParcela = paraDinheiro(dto.parcelado.valorParcela, `${caminho}.parcelado.valorParcela`)
  if (!valorParcela.ok) return valorParcela
  const aVistaValor = paraDinheiro(dto.aVista.valor, `${caminho}.aVista.valor`)
  if (!aVistaValor.ok) return aVistaValor

  let de: Dinheiro | undefined
  if (dto.de) {
    const resultadoDe = paraDinheiro(dto.de, `${caminho}.de`)
    if (!resultadoDe.ok) return resultadoDe
    de = resultadoDe.valor
  }

  const preco = Preco.de({
    parcelado: {
      total: total.valor,
      parcelas: dto.parcelado.parcelas,
      valorParcela: valorParcela.valor,
    },
    aVista: { valor: aVistaValor.valor, descontoPercentual: dto.aVista.descontoPercentual },
    de,
  })
  if (!preco.ok) return falha(erroDeContrato(ENDPOINT, caminho, preco.erro.motivo))
  return preco
}

export function paraProdutoResumo(dto: ProdutoResumoDTO): Result<ProdutoResumo, ErroDeContrato> {
  const imagem = paraImagem(dto.imagem)
  if (!imagem.ok) return imagem

  const preco = paraPreco(dto.preco, 'preco')
  if (!preco.ok) return preco

  let frete: SeloFrete | undefined
  if (dto.freteGratis) {
    const valorMinimo = paraDinheiro(dto.freteGratis.valorMinimo, 'freteGratis.valorMinimo')
    if (!valorMinimo.ok) return valorMinimo
    frete = { regiao: dto.freteGratis.regiao, valorMinimo: valorMinimo.valor }
  }

  return ok({
    id: dto.id,
    slug: dto.slug,
    nome: dto.nome,
    marca: { slug: dto.marca.slug, nome: dto.marca.nome },
    medida: { rotulo: dto.medida.rotulo },
    imagem: imagem.valor,
    disponibilidade: dto.disponibilidade,
    promocao: dto.promocao,
    tem360: dto.tem360,
    preco: preco.valor,
    nota: dto.avaliacao?.nota,
    totalAvaliacoes: dto.avaliacao?.total,
    frete,
  })
}
