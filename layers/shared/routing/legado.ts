// T-1502 · REQ-15-05 (ADR 0008): para onde vão as URLs do site atual. Função pura; quem responde o
// 301 é `server/middleware/redirecionamentos.ts`.

/** O id é o que identifica a marca em `/3/<id>/<Nome>` no site atual (sitemap de produção). */
const MARCA_POR_ID: Readonly<Record<string, string>> = {
  '1': 'yokohama',
  '13': 'pirelli',
  '22': 'hankook',
  '25': 'continental',
  '29': 'bridgestone',
  '32': 'firestone',
  '33': 'prinx',
  '34': 'fortune',
  '35': 'general-tire',
  '36': 'alliance',
  '37': 'barum',
  '38': 'nexen',
  '39': 'apollo',
  '40': 'cooper',
  '41': 'galaxy',
  '43': 'goodyear',
  '45': 'vredestein',
}

const MARCA_LEGADA = /^\/3\/(\d+)\/[^/]+\/?$/

// T-1623 · REQ-16-07: o blog atual é `/Blog` (com maiúscula) e `/autor/<slug>`. As expressões
// diferenciam maiúsculas de propósito: `/blog` é o destino e não pode redirecionar para si.
const BLOG_LEGADO = /^\/Blog(?:\/Categoria)?\/?$/
const ARTIGO_LEGADO = /^\/Blog\/([^/]+)\/?$/
const CATEGORIA_LEGADA = /^\/Blog\/Categoria\/([^/]+)\/?$/
const AUTOR_LEGADO = /^\/autor\/([^/]+)\/?$/

/** Três artigos de produção têm `_` ou `--`, fora do formato de `Slug` (D18). */
function slugDoContrato(slug: string): string {
  return slug.replace(/[_-]+/g, '-')
}

/** No blog atual a página é `pg`; aqui é `pagina`, e a primeira não vai na URL. */
function consultaDoBlog(consulta: string): string {
  const parametros = consulta
    .slice(1)
    .split('&')
    .filter((parametro) => parametro && parametro !== 'pg=1')
    .map((parametro) => parametro.replace(/^pg=/, 'pagina='))
  return parametros.length ? `?${parametros.join('&')}` : ''
}

function destinoDoBlog(pathname: string): string | null {
  if (BLOG_LEGADO.test(pathname)) return '/blog'

  const categoria = CATEGORIA_LEGADA.exec(pathname)?.[1]
  if (categoria) return `/blog/categoria/${slugDoContrato(categoria)}`

  const artigo = ARTIGO_LEGADO.exec(pathname)?.[1]
  if (artigo) return `/blog/${slugDoContrato(artigo)}`

  const autor = AUTOR_LEGADO.exec(pathname)?.[1]
  return autor ? `/blog/autor/${slugDoContrato(autor)}` : null
}

function destinoDaMarca(pathname: string): string | null {
  const id = MARCA_LEGADA.exec(pathname)?.[1]
  const slug = id === undefined ? undefined : MARCA_POR_ID[id]
  return slug ? `/c/${slug}` : null
}

/** `caminho` pode trazer `?consulta`, que segue para o destino. `null`: não há para onde levar. */
export function redirecionamentoLegado(caminho: string): string | null {
  const inicio = caminho.indexOf('?')
  const pathname = inicio < 0 ? caminho : caminho.slice(0, inicio)
  const consulta = inicio < 0 ? '' : caminho.slice(inicio)

  const marca = destinoDaMarca(pathname)
  if (marca) return `${marca}${consulta}`

  const blog = destinoDoBlog(pathname)
  return blog ? `${blog}${consultaDoBlog(consulta)}` : null
}
