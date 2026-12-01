import type { Page } from '@playwright/test'

// Módulo 04: ajudas comuns aos e2e da página de produto.
export const NOME_DO_3016 = 'Pneu Yokohama G058 CV 235/55 R18 100V'
export const NOME_DO_4360 = 'Pneu Nexen Nfera-SU4 185/60 R14 82H'

/** Texto sem espaço inseparável nem quebras (o `Dinheiro.formatar()` usa NBSP depois do R$). */
export function texto(valor: string | null): string {
  return (valor ?? '').replace(/\s+/g, ' ').trim()
}

/** Abre o produto e espera a hidratação (cliques em controles do cliente vêm depois). */
export async function abrirProduto(page: Page, id: string): Promise<void> {
  await page.goto(`/p/${id}`)
  await page.waitForLoadState('networkidle')
}

/** Rola a página inteira aos poucos, para as imagens com `loading="lazy"` carregarem de verdade
 *  (a etiqueta do INMETRO fica no meio da página, fora do alcance de um salto só até o fim). */
export async function rolarAteOFim(page: Page): Promise<void> {
  const altura = await page.evaluate(() => document.body.scrollHeight)
  const passo = await page.evaluate(() => window.innerHeight)
  for (let y = 0; y <= altura; y += passo) {
    await page.evaluate((alvo) => window.scrollTo(0, alvo), y)
    await page.waitForTimeout(50)
  }
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => window.scrollTo(0, 0))
}

/** Mesmo cálculo de cor que a página faria para `var(--ts-acao)`. */
export function corDoToken(page: Page, token: string): Promise<string> {
  return page.evaluate((nome) => {
    const prova = document.createElement('span')
    prova.style.backgroundColor = `var(${nome})`
    document.body.appendChild(prova)
    const cor = getComputedStyle(prova).backgroundColor
    prova.remove()
    return cor
  }, token)
}
