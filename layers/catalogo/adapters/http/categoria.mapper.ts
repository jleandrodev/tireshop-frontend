import {
  erroDeContrato,
  falha,
  HtmlSeguro,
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
// (T-0318) já mapeados — arte e busca pré-preenchida continuam fora até a tela que precisar.
export function paraCategoria(dto: CategoriaDTO): Result<Categoria, ErroDeContrato> {
  const slug = Slug.de(dto.slug)
  if (!slug.ok) return falha(erroDeContrato(ENDPOINT, 'slug', slug.erro.motivo))

  let textoApoio: Categoria['textoApoio']
  if (dto.textoApoio) {
    const html = HtmlSeguro.criar(dto.textoApoio.html)
    if (!html.ok) return falha(html.erro)
    textoApoio = { titulo: dto.textoApoio.titulo, html: html.valor }
  }

  return ok({
    slug: slug.valor,
    tipo: dto.tipo,
    titulo: dto.titulo,
    migalhas: dto.migalhas,
    seo: dto.seo,
    faq: dto.faq,
    departamento: dto.departamento ?? undefined,
    textoApoio,
  })
}
