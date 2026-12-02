import { expect, type Page } from '@playwright/test'
import { urlDaApi } from './_api'

// Módulo 06: ajudas comuns aos testes do carrinho. `page.request` divide os cookies com o
// navegador, então o que ele põe no carrinho do mock é o carrinho da mesma sessão da página.
export const NOME_DO_3084 =
  'Pneu Hankook Ventus Prime 2 K115 225/45 R17 91V (Pneu Original Hyundai i30 e VW Golf)'

export async function prepararCarrinho(
  page: Page,
  itens: readonly { produtoId: string; quantidade: number }[],
): Promise<void> {
  await page.request.get(urlDaApi('/carrinho'))
  for (const item of itens) {
    const resposta = await page.request.post(urlDaApi('/carrinho/itens'), { data: item })
    expect(resposta.ok()).toBe(true)
  }
}

export function botaoDoCarrinho(page: Page) {
  return page.locator('header button.ts-header__carrinho')
}

export function minicart(page: Page) {
  return page.getByRole('dialog', { name: 'Seu carrinho' })
}

// O carrinho é lido no navegador, depois que a página abre (REQ-06-14). `networkidle` garante a
// hidratação e a leitura de /carrinho (o rótulo do botão já vem do servidor, não serve de sinal).
export async function esperarCarrinhoCarregado(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle')
  await expect(botaoDoCarrinho(page)).toHaveAttribute('aria-label', /^Carrinho, /)
}
