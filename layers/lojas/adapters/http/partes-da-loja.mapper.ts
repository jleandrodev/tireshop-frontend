import {
  erroDeContrato,
  falha,
  HtmlSeguro,
  Imagem,
  ok,
  type ErroDeContrato,
  type Result,
} from '#layers/shared'
import { Contato } from '../../domain/contato'
import { Endereco } from '../../domain/endereco'
import { Horario } from '../../domain/horario'
import type { PerguntaDaLoja, TextoDeApoioDaLoja } from '../../domain/textos-da-loja'
import type { ImagemDTO, ItemDeFaqDTO, LojaResumoDTO, TextoDeApoioDTO } from './loja-resumo.schema'

// T-1208/T-1209 · REQ-12-25: as traduções comuns ao hub (`GET /lojas`) e à loja (`GET
// /lojas/{slug}`). Toda recusa do domínio vira `ErroDeContrato`, com o endpoint e o caminho do
// campo (o DTO passou no schema, mas o domínio tem regra a mais: UF, WhatsApp, HTML seguro).
export type Origem = { readonly endpoint: string; readonly caminho: string }

function noCaminho(origem: Origem, campo: string): string {
  return origem.caminho ? `${origem.caminho}.${campo}` : campo
}

export function comoContrato<T>(
  resultado: Result<T, { readonly motivo: string } | ErroDeContrato>,
  origem: Origem,
  campo: string,
): Result<T, ErroDeContrato> {
  if (resultado.ok) return resultado
  const motivo = 'motivo' in resultado.erro ? resultado.erro.motivo : resultado.erro.mensagem
  return falha(erroDeContrato(origem.endpoint, noCaminho(origem, campo), motivo))
}

export function paraImagem(
  dto: ImagemDTO,
  origem: Origem,
  campo: string,
): Result<Imagem, ErroDeContrato> {
  return comoContrato(Imagem.de(dto), origem, campo)
}

export function paraTextoDeApoio(
  dto: TextoDeApoioDTO | null,
  origem: Origem,
): Result<TextoDeApoioDaLoja | undefined, ErroDeContrato> {
  if (!dto) return ok(undefined)
  const html = comoContrato(HtmlSeguro.criar(dto.html), origem, 'textoApoio.html')
  if (!html.ok) return html
  return ok({ titulo: dto.titulo, html: html.valor })
}

export function paraPerguntas(
  dto: readonly ItemDeFaqDTO[],
  origem: Origem,
): Result<PerguntaDaLoja[], ErroDeContrato> {
  const perguntas: PerguntaDaLoja[] = []
  for (const [indice, item] of dto.entries()) {
    const resposta = comoContrato(
      HtmlSeguro.criar(item.respostaHtml),
      origem,
      `faq.${indice}.respostaHtml`,
    )
    if (!resposta.ok) return resposta
    perguntas.push({ pergunta: item.pergunta, resposta: resposta.valor })
  }
  return ok(perguntas)
}

export type PartesDoResumo = {
  readonly endereco: Endereco
  readonly horario: Horario
  readonly contato: Contato
  readonly foto: Imagem
}

/** Endereço, horário, contato e foto — o que o resumo e a loja completa têm em comum. */
export function paraPartesDoResumo(
  dto: LojaResumoDTO,
  origem: Origem,
  redes: { instagram?: string; facebook?: string } = {},
): Result<PartesDoResumo, ErroDeContrato> {
  const endereco = comoContrato(Endereco.criar(dto.endereco), origem, 'endereco.uf')
  if (!endereco.ok) return endereco
  const horario = comoContrato(Horario.criar(dto.horario), origem, 'horario')
  if (!horario.ok) return horario
  const contato = comoContrato(
    Contato.criar({ telefone: dto.telefone, whatsapp: dto.whatsapp, ...redes }),
    origem,
    'whatsapp',
  )
  if (!contato.ok) return contato
  const foto = paraImagem(dto.foto, origem, 'foto')
  if (!foto.ok) return foto
  return ok({
    endereco: endereco.valor,
    horario: horario.valor,
    contato: contato.valor,
    foto: foto.valor,
  })
}
