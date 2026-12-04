import { breadcrumbList, faqPage, rotas, type Metadados, type Migalha } from '#layers/shared'
import type { Categoria } from '../domain/categoria'
import { CriterioDeListagem } from '../domain/criterio-de-listagem'

// T-0318 · REQ-03-15 (ADR 0011, docs/domain/catalogo.md): função pura — a página aplica o
// resultado com `useSeoMeta`/`useHead` (T-0106). A ordem nunca entra na canônica (variações de
// ordenação da mesma lista contam como a mesma página, para o buscador); página e facetas sim.
// Filtro marcado vira `noindex`: não vale indexar toda combinação possível de facetas.
export function metadadosDaCategoria(
  categoria: Categoria,
  criterio: CriterioDeListagem,
  origem: string,
  opcoes?: { semProdutos?: boolean },
): Metadados {
  const titulo =
    criterio.pagina > 1
      ? `${categoria.seo.titulo} — página ${criterio.pagina}`
      : categoria.seo.titulo

  const query = criterio.paraQuery()
  query.delete('ordem')
  // T-1304 · REQ-13-01 (spec 13, seção 6): nem parâmetro de teste (`_falha`, `_atraso`) nem de
  // campanha (`utm_*`) entram na canônica — a auditoria achou os dois passando como faceta.
  for (const chave of [...query.keys()]) {
    if (chave.startsWith('_') || chave.startsWith('utm_')) query.delete(chave)
  }
  const canonica = `${origem}${rotas.categoria(categoria.slug.valor)}${
    query.toString() ? `?${query}` : ''
  }`

  const migalhas: readonly Migalha[] = [
    { rotulo: 'Home', href: rotas.home() },
    ...categoria.migalhas,
  ]

  const jsonLd: unknown[] = [breadcrumbList(migalhas, origem)]
  const faq = faqPage(categoria.faq)
  if (faq) jsonLd.push(faq)

  return {
    titulo,
    descricao: categoria.seo.descricao,
    canonica,
    // T-1506 · REQ-15-02: página de marca sem nenhum pneu não vale indexar.
    robots: criterio.temFiltro() || opcoes?.semProdutos ? 'noindex, follow' : 'index, follow',
    jsonLd,
  }
}
