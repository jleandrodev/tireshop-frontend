import { ok, type ErroDeContrato, type Result } from '#layers/shared'
import { HubDeLojas } from '../../domain/hub-de-lojas'
import { LojaResumo } from '../../domain/loja-resumo'
import type { HubDeLojasDTO } from './hub-de-lojas.schema'
import type { LojaResumoDTO } from './loja-resumo.schema'
import {
  comoContrato,
  paraPartesDoResumo,
  paraPerguntas,
  paraTextoDeApoio,
  type Origem,
} from './partes-da-loja.mapper'

// T-1208 · REQ-12-25 (docs/api/openapi.yaml, HubDeLojas): traduz o DTO de `GET /lojas` para o
// modelo do contexto. O DTO não sai de adapters/. `agendamentoUrl: null` vira loja sem
// agendamento; `textoApoio: null` e `faq: []` são um hub sem texto e sem perguntas.
const ENDPOINT = 'GET /lojas'

export function paraLojaResumo(
  dto: LojaResumoDTO,
  origem: Origem = { endpoint: ENDPOINT, caminho: '' },
): Result<LojaResumo, ErroDeContrato> {
  const partes = paraPartesDoResumo(dto, origem)
  if (!partes.ok) return partes
  return comoContrato(
    LojaResumo.criar({
      slug: dto.slug,
      cidade: dto.cidade,
      uf: dto.uf,
      nome: dto.nome,
      ...partes.valor,
      servicos: dto.servicosResumo,
      agendamentoUrl: dto.agendamentoUrl ?? undefined,
      mapaUrl: dto.mapaUrl,
    }),
    origem,
    'slug',
  )
}

export function paraHubDeLojas(dto: HubDeLojasDTO): Result<HubDeLojas, ErroDeContrato> {
  const origem: Origem = { endpoint: ENDPOINT, caminho: '' }

  const lojas: LojaResumo[] = []
  for (const [indice, item] of dto.lojas.entries()) {
    const loja = paraLojaResumo(item, { endpoint: ENDPOINT, caminho: `lojas.${indice}` })
    if (!loja.ok) return loja
    lojas.push(loja.valor)
  }

  const textoApoio = paraTextoDeApoio(dto.textoApoio, origem)
  if (!textoApoio.ok) return textoApoio
  const faq = paraPerguntas(dto.faq, origem)
  if (!faq.ok) return faq

  return ok(
    HubDeLojas.de({
      titulo: dto.titulo,
      intro: dto.intro,
      lojas,
      textoApoio: textoApoio.valor,
      faq: faq.valor,
      seo: dto.seo,
    }),
  )
}
