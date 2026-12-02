import { classificarHref, resolverRota, rotas } from '../routing/rotas'
import { origemDoSite } from './robots'

// T-1303 · REQ-13-04 (ADR 0011): o `sitemap.xml`, como funções puras. Só entra caminho interno,
// sem parâmetro, refeito por `rotas.*` (a mesma fonte das URLs da tela); o resto (link externo,
// `?pagina=2`, item sem `href`) fica de fora. Quem junta os caminhos dos contratos é a rota
// `server/routes/sitemap.xml.ts`.

/** Refaz um `href` vindo da API por `rotas.*`; devolve `undefined` se não é uma página de
 *  categoria interna e sem parâmetro (link externo, âncora, página 2, `null`). */
export function caminhoDeCategoria(href: string | null): string | undefined {
  if (classificarHref(href) !== 'interno' || !href || /[?#]/.test(href)) return undefined
  const rota = resolverRota(href)
  return rota.tipo === 'categoria' && rota.pagina === 1 ? rotas.categoria(rota.slug) : undefined
}

/** URLs absolutas a partir da origem do site, sem repetição, na ordem em que chegaram. */
export function urlsDoSitemap(siteUrl: string, caminhos: readonly string[]): string[] {
  const origem = origemDoSite(siteUrl)
  const urls = caminhos
    .filter((caminho) => caminho.startsWith('/') && !/[?#]/.test(caminho))
    .map((caminho) => new URL(caminho, origem).toString())
  return [...new Set(urls)]
}

function escaparXml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function xmlDoSitemap(urls: readonly string[]): string {
  const itens = urls.map((url) => `  <url><loc>${escaparXml(url)}</loc></url>`)
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...itens,
    '</urlset>',
    '',
  ].join('\n')
}
