import type { Page, Route } from '@playwright/test'

// Módulo 09: ajudas comuns aos e2e da Home. Ofertas, lojas e a faixa de avaliações são buscadas
// no navegador (REQ-09-16), então `page.route` alcança essas chamadas — e só elas.

export function texto(valor: string | null): string {
  return (valor ?? '').replace(/\s+/g, ' ').trim()
}

/** Reescreve as chamadas do mock que casam com `filtro`, acrescentando `consulta` (ex.:
 *  `_falha=500`) — a convenção do mock para falha e latência. */
export async function acrescentarNaConsulta(
  page: Page,
  filtro: (url: URL) => boolean,
  consulta: Record<string, string>,
): Promise<void> {
  await page.route(
    (url) => url.pathname.startsWith('/api/mock/') && filtro(url),
    (rota: Route) => {
      const url = new URL(rota.request().url())
      for (const [chave, valor] of Object.entries(consulta)) url.searchParams.set(chave, valor)
      return rota.continue({ url: url.toString() })
    },
  )
}

/** Abre a Home e espera a hidratação e os blocos buscados no navegador. */
export async function abrirHome(page: Page): Promise<void> {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
}

export function ofertas(page: Page) {
  return page.locator('section#ofertas')
}

export function secaoDeLojas(page: Page) {
  return page.locator('section#lojas')
}

/** Os ids/rótulos das seções de primeiro nível do conteúdo, na ordem do DOM. */
export function ordemDasSecoes(page: Page): Promise<string[]> {
  return page
    .locator('#conteudo .ts-home > section, #conteudo .ts-home > div')
    .evaluateAll((secoes) =>
      secoes.map((secao) => {
        const h = secao.querySelector('h1, h2')
        return (
          secao.id ||
          secao.getAttribute('aria-label') ||
          (h?.textContent ?? '').replace(/\s+/g, ' ').trim() ||
          secao.className
        )
      }),
    )
}
