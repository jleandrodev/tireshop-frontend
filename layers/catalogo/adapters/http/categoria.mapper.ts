import {
  erroDeContrato,
  falha,
  HtmlSeguro,
  Imagem,
  ok,
  Slug,
  type ErroDeContrato,
  type Result,
} from '#layers/shared'
import type { Categoria } from '../../domain/categoria'
import type { CategoriaDTO } from './categoria.schema'

const ENDPOINT = 'GET /categorias/{slug}'

// T-0310/T-0316/T-0318 · REQ-03-01, REQ-03-15, REQ-03-16 (docs/api/openapi.yaml): traduz o DTO
// pro modelo do contexto. O DTO não sai de adapters/. `titulo`/`migalhas` (T-0316) e `seo`/`faq`
// (T-0318) e `arte` (T-1432) já mapeados — a busca pré-preenchida continua fora.
export function paraCategoria(dto: CategoriaDTO): Result<Categoria, ErroDeContrato> {
  const slug = Slug.de(dto.slug)
  if (!slug.ok) return falha(erroDeContrato(ENDPOINT, 'slug', slug.erro.motivo))

  let textoApoio: Categoria['textoApoio']
  // HTML recusado tira só o texto de apoio: a listagem continua.
  if (dto.textoApoio) {
    const html = HtmlSeguro.criar(dto.textoApoio.html)
    if (html.ok) textoApoio = { titulo: dto.textoApoio.titulo, html: html.valor }
  }

  const computador = Imagem.de(dto.arte.computador)
  if (!computador.ok) {
    return falha(erroDeContrato(ENDPOINT, 'arte.computador', computador.erro.motivo))
  }
  const celular = Imagem.de(dto.arte.celular)
  if (!celular.ok) return falha(erroDeContrato(ENDPOINT, 'arte.celular', celular.erro.motivo))

  return ok({
    slug: slug.valor,
    tipo: dto.tipo,
    titulo: dto.titulo,
    migalhas: dto.migalhas,
    seo: dto.seo,
    faq: dto.faq,
    arte: { computador: computador.valor, celular: celular.valor, href: dto.arte.href },
    departamento: dto.departamento ?? undefined,
    textoApoio,
  })
}
