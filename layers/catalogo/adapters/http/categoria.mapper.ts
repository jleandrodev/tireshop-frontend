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

// T-0310 · REQ-03-01, REQ-03-16 (docs/api/openapi.yaml): traduz o DTO pro modelo do contexto. O
// DTO não sai de adapters/. Só os campos que esta task testa (departamento, texto de apoio) —
// título, arte, busca, migalhas, FAQ e SEO entram quando a task que os mostrar precisar.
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
    departamento: dto.departamento ?? undefined,
    textoApoio,
  })
}
