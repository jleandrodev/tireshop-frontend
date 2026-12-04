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

/** `caminho` pode trazer `?consulta`, que segue para o destino. `null`: não há para onde levar. */
export function redirecionamentoLegado(caminho: string): string | null {
  const inicio = caminho.indexOf('?')
  const pathname = inicio < 0 ? caminho : caminho.slice(0, inicio)
  const consulta = inicio < 0 ? '' : caminho.slice(inicio)

  const id = MARCA_LEGADA.exec(pathname)?.[1]
  const slug = id === undefined ? undefined : MARCA_POR_ID[id]
  return slug ? `/c/${slug}${consulta}` : null
}
