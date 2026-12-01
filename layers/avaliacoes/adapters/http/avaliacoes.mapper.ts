import { erroDeContrato, falha, ok, Pagina, type ErroDeContrato, type Result } from '#layers/shared'
import { Avaliacao } from '../../domain/avaliacao'
import { AVALIACOES_POR_VEZ } from '../../domain/fatia-de-avaliacoes'
import { Nota } from '../../domain/nota'
import { ResumoAvaliacoes } from '../../domain/resumo-avaliacoes'
import type { AvaliacaoDTO, FatiaDeAvaliacoesDTO, ResumoDeAvaliacoesDTO } from './avaliacoes.schema'

// T-0705 · REQ-07-02, REQ-07-03, REQ-07-04: funções puras do DTO para o domínio. O DTO não sai de
// adapters/. A data chega como "AAAA-MM-DD" e vira `Date` em UTC (nunca no fuso do servidor).
function paraData(iso: string): Date | undefined {
  const data = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === iso ? data : undefined
}

export function paraAvaliacao(
  dto: AvaliacaoDTO,
  endpoint: string,
  caminho: string,
): Result<Avaliacao, ErroDeContrato> {
  const data = paraData(dto.data)
  if (!data) return falha(erroDeContrato(endpoint, `${caminho}.data`, `data inválida: ${dto.data}`))

  const avaliacao = Avaliacao.criar({ ...dto, data })
  if (avaliacao.ok) return avaliacao
  const campo = avaliacao.erro.tipo === 'AvaliacaoInvalida' ? avaliacao.erro.campo : 'nota'
  return falha(erroDeContrato(endpoint, `${caminho}.${campo}`, avaliacao.erro.motivo))
}

function paraAvaliacoes(
  dtos: readonly AvaliacaoDTO[],
  endpoint: string,
  caminho: string,
): Result<Avaliacao[], ErroDeContrato> {
  const avaliacoes: Avaliacao[] = []
  for (const [indice, dto] of dtos.entries()) {
    const avaliacao = paraAvaliacao(dto, endpoint, `${caminho}.${indice}`)
    if (!avaliacao.ok) return avaliacao
    avaliacoes.push(avaliacao.valor)
  }
  return ok(avaliacoes)
}

export function paraResumoAvaliacoes(
  dto: ResumoDeAvaliacoesDTO,
  endpoint: string,
): Result<ResumoAvaliacoes, ErroDeContrato> {
  const nota = Nota.criar(dto.nota)
  if (!nota.ok) return falha(erroDeContrato(endpoint, 'nota', nota.erro.motivo))

  const destaques = paraAvaliacoes(dto.destaques, endpoint, 'destaques')
  if (!destaques.ok) return destaques

  const resumo = ResumoAvaliacoes.criar({
    nota: nota.valor,
    total: dto.total,
    destaques: destaques.valor,
    ilustrativo: dto.ilustrativo,
  })
  return resumo.ok ? resumo : falha(erroDeContrato(endpoint, 'total', resumo.erro.motivo))
}

/** A fatia do contrato vira a página `pagina` da lista (5 por página). */
export function paraPaginaDeAvaliacoes(
  dto: FatiaDeAvaliacoesDTO,
  pagina: number,
  endpoint: string,
): Result<Pagina<Avaliacao>, ErroDeContrato> {
  const itens = paraAvaliacoes(dto.itens, endpoint, 'itens')
  if (!itens.ok) return itens

  const resultado = Pagina.de({
    pagina,
    porPagina: AVALIACOES_POR_VEZ,
    total: dto.total,
    itens: itens.valor,
  })
  return resultado.ok ? resultado : falha(erroDeContrato(endpoint, '', resultado.erro.motivo))
}
