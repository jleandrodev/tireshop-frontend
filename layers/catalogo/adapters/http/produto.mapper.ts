import {
  Dinheiro,
  HtmlSeguro,
  Imagem,
  erroDeContrato,
  falha,
  ok,
  type ErroDeContrato,
  type Result,
} from '#layers/shared'
import { Giro360 } from '../../domain/giro-360'
import { IndiceCarga, IndiceVelocidade } from '../../domain/indices'
import { Produto, type FormaDePagamento, type PerguntaDoProduto } from '../../domain/produto'
import type { ProdutoDTO } from './produto.schema'
import { paraProdutoResumo } from './produto-resumo.mapper'

// T-0409 · REQ-04-02..REQ-04-20 (docs/api/openapi.yaml, Produto): função pura, DTO → `Produto`.
// O DTO não sai de adapters/. `null` da API vira ausência (`undefined`), nunca erro. A descrição
// e as respostas da FAQ só entram como `HtmlSeguro` (lista branca, T-0104): `<script>` ou
// atributo fora da lista vira `ErroDeContrato`, com o caminho. Giro fora do intervalo do domínio
// (12 a 36 quadros) vira ausência — a página mostra a foto, em vez de cair inteira por isso.
const ENDPOINT = 'GET /produtos/{id}'

function contrato(caminho: string, mensagem: string): Result<never, ErroDeContrato> {
  return falha(erroDeContrato(ENDPOINT, caminho, mensagem))
}

function paraImagem(dto: ProdutoDTO['galeria'][number], caminho: string) {
  const resultado = Imagem.de(dto)
  return resultado.ok ? resultado : contrato(caminho, resultado.erro.motivo)
}

function paraHtml(
  html: string,
  caminho: string,
  opcoes?: { tabelas?: boolean },
): Result<HtmlSeguro, ErroDeContrato> {
  const resultado = HtmlSeguro.criar(html, opcoes)
  return resultado.ok ? resultado : contrato(caminho, resultado.erro.mensagem)
}

function paraGaleria(dto: ProdutoDTO['galeria']): Result<Imagem[], ErroDeContrato> {
  const imagens: Imagem[] = []
  for (const [indice, item] of dto.entries()) {
    const imagem = paraImagem(item, `galeria.${indice}`)
    if (!imagem.ok) return imagem
    imagens.push(imagem.valor)
  }
  return ok(imagens)
}

function paraFormasDePagamento(
  dto: ProdutoDTO['formasPagamento'],
): Result<FormaDePagamento[], ErroDeContrato> {
  const formas: FormaDePagamento[] = []
  for (const [indice, forma] of dto.entries()) {
    const valorParcela = Dinheiro.deCentavos(forma.valorParcela.centavos, forma.valorParcela.moeda)
    if (!valorParcela.ok) {
      return contrato(`formasPagamento.${indice}.valorParcela`, valorParcela.erro.motivo)
    }
    formas.push({
      rotulo: forma.rotulo,
      parcelas: forma.parcelas,
      valorParcela: valorParcela.valor,
      observacao: forma.observacao ?? undefined,
    })
  }
  return ok(formas)
}

function paraPerguntas(dto: ProdutoDTO['faq']): Result<PerguntaDoProduto[], ErroDeContrato> {
  const perguntas: PerguntaDoProduto[] = []
  for (const [indice, item] of dto.entries()) {
    const resposta = paraHtml(item.respostaHtml, `faq.${indice}.respostaHtml`)
    if (!resposta.ok) return resposta
    perguntas.push({ pergunta: item.pergunta, resposta: resposta.valor })
  }
  return ok(perguntas)
}

function paraIndices(
  dto: ProdutoDTO,
): Result<{ carga?: IndiceCarga; velocidade?: IndiceVelocidade }, ErroDeContrato> {
  let carga: IndiceCarga | undefined
  if (dto.indiceCarga) {
    const resultado = IndiceCarga.de(dto.indiceCarga)
    if (!resultado.ok) return contrato('indiceCarga', resultado.erro.motivo)
    carga = resultado.valor
  }
  let velocidade: IndiceVelocidade | undefined
  if (dto.indiceVelocidade) {
    const resultado = IndiceVelocidade.de(dto.indiceVelocidade)
    if (!resultado.ok) return contrato('indiceVelocidade', resultado.erro.motivo)
    velocidade = resultado.valor
  }
  return ok({ carga, velocidade })
}

function paraGiro(dto: ProdutoDTO['giro360']): Giro360 | undefined {
  if (!dto) return undefined
  const resultado = Giro360.de(dto)
  return resultado.ok ? resultado.valor : undefined
}

export function paraProduto(dto: ProdutoDTO): Result<Produto, ErroDeContrato> {
  const resumo = paraProdutoResumo(dto)
  if (!resumo.ok) return resumo

  const galeria = paraGaleria(dto.galeria)
  if (!galeria.ok) return galeria

  let inmetro: Imagem | undefined
  if (dto.inmetro) {
    const imagem = paraImagem(dto.inmetro, 'inmetro')
    if (!imagem.ok) return imagem
    inmetro = imagem.valor
  }

  const indices = paraIndices(dto)
  if (!indices.ok) return indices

  const descricao = paraHtml(dto.descricaoHtml, 'descricaoHtml', { tabelas: true })
  if (!descricao.ok) return descricao

  const formasPagamento = paraFormasDePagamento(dto.formasPagamento)
  if (!formasPagamento.ok) return formasPagamento

  const perguntas = paraPerguntas(dto.faq)
  if (!perguntas.ok) return perguntas

  return ok(
    Produto.de({
      ...resumo.valor,
      marca: dto.marca,
      medida: dto.medida,
      departamento: dto.departamento,
      runFlat: dto.runFlat,
      desenho: dto.desenho || undefined,
      ean: dto.ean ?? undefined,
      originalDe: dto.originalDe ?? undefined,
      indiceCarga: indices.valor.carga,
      indiceVelocidade: indices.valor.velocidade,
      galeria: galeria.valor,
      giro360: paraGiro(dto.giro360),
      descricao: descricao.valor,
      ficha: dto.ficha,
      inmetro,
      veiculos: dto.veiculos,
      garantia: dto.garantia ?? undefined,
      formasPagamento: formasPagamento.valor,
      previsaoChegada: dto.previsaoChegada ?? undefined,
      migalhas: dto.migalhas,
      perguntas: perguntas.valor,
      seo: dto.seo,
    }),
  )
}
