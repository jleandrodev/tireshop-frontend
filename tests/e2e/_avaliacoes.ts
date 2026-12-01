import type { Page, Route } from '@playwright/test'

// Módulo 07: ajudas comuns aos e2e das avaliações. As avaliações do produto são buscadas no
// navegador (REQ-07-10), então `page.route` alcança essas chamadas — e só elas.

export function secaoDeAvaliacoes(page: Page) {
  return page.locator('#avaliacoes-produto')
}

export function listaDeAvaliacoes(page: Page) {
  return secaoDeAvaliacoes(page).locator('.ts-avaliacoes__lista > li')
}

export function botaoVerMais(page: Page) {
  return secaoDeAvaliacoes(page).locator('button.ts-avaliacoes__mais')
}

/** Reescreve as chamadas de avaliações que casam com `filtro`, acrescentando `consulta` (ex.:
 *  `_falha=500`, `_atraso=1500`) — a convenção do mock para falha e latência. */
export async function acrescentarNaConsulta(
  page: Page,
  filtro: (url: URL) => boolean,
  consulta: Record<string, string>,
): Promise<void> {
  await page.route(
    (url) =>
      url.pathname.startsWith('/api/mock/') && url.pathname.includes('/avaliacoes') && filtro(url),
    (route: Route) => {
      const url = new URL(route.request().url())
      for (const [chave, valor] of Object.entries(consulta)) url.searchParams.set(chave, valor)
      return route.continue({ url: url.toString() })
    },
  )
}

/** Rola até a seção e espera a nota do produto (o resumo chegou). */
export async function abrirSecao(page: Page): Promise<void> {
  await secaoDeAvaliacoes(page).scrollIntoViewIfNeeded()
  await secaoDeAvaliacoes(page).locator('.ts-nota__valor').waitFor()
}
