import type { Page } from '@playwright/test'

// Módulo 08: ajudas comuns aos e2e do Comparar. Os três de `produtos-comparar.json` e os nomes que
// os testes procuram.
export const NOME_DO_3026 = 'Pneu Bridgestone Turanza T005 225/45 R17 91W'
export const NOME_DO_4223 = 'Pneu Firestone F-700+ 225/45 R17 91W'

/** Abre o Comparar e espera a hidratação e a leitura da sessão (cliques vêm depois). */
export async function abrirComparar(page: Page, ids: readonly string[] = []): Promise<void> {
  await page.goto(ids.length > 0 ? `/comparar?p=${ids.join(',')}` : '/comparar')
  await page.waitForLoadState('networkidle')
}

export function colunas(page: Page) {
  return page.locator('table.ts-comp thead th.ts-comp__col')
}

export function contador(page: Page) {
  return page.locator('.ts-seletor__contagem [role="status"]')
}

export function etiquetas(page: Page) {
  return page.locator('.ts-seletor__chip')
}

export function itensDaLista(page: Page) {
  return page.locator('.ts-seletor__lista .ts-seletor__item')
}

export function caixaDe(page: Page, nome: RegExp) {
  return page.locator('.ts-seletor__lista').getByRole('checkbox', { name: nome })
}

/** A URL depois do `router.replace`: o Vue Router pode deixar a vírgula como está ou como %2C. */
export function urlComP(ids: readonly string[]): RegExp {
  return new RegExp(`/comparar\\?p=${ids.join('(,|%2C)')}$`)
}
