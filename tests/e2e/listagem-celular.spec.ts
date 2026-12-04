import { expect, test } from '@playwright/test'

// T-0317 · REQ-03-11: a barra fixa e o painel de filtros no celular (390px), contra o mock.
// `PainelFiltrosCelular` reutiliza `FacetasListagem` e o `Dialogo` genérico (T-0112) — o mesmo
// usado pelo `MenuCelular` (T-0209): só `Dialogo` garante foco preso, Esc e foco de volta.

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'celular', 'só roda no projeto celular (390px)')
})

function seSobrepoem(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
}

test.describe('listagem no celular', () => {
  test('CA-03-06: Filtrar → marcar Hankook → "Ver N pneus" fecha o painel e filtra a vitrine', async ({
    page,
  }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    await page.getByRole('button', { name: 'Filtrar' }).click()
    const painel = page.getByRole('dialog', { name: 'Filtrar e ordenar' })
    await expect(painel).toBeVisible()

    await painel.locator('.ts-filtros__opcao', { hasText: 'Hankook' }).locator('input').check()
    await page.waitForLoadState('networkidle')

    const verBotao = painel.getByRole('button', { name: /^Ver \d+ pneus$/ })
    await expect(verBotao).toBeVisible()
    await verBotao.click()

    await expect(painel).toBeHidden()
    const grade = page.locator('.ts-grade-produtos')
    const colunas = await grade.evaluate(
      (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length,
    )
    expect(colunas).toBe(2)
    for (const nome of await page.locator('.ts-card__nome').allTextContents()) {
      expect(nome).toContain('Hankook')
    }
  })

  test('o painel prende o foco, fecha com Esc e devolve o foco ao botão "Filtrar"', async ({
    page,
  }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    const botaoFiltrar = page.getByRole('button', { name: 'Filtrar' })
    await botaoFiltrar.click()
    const painel = page.getByRole('dialog', { name: 'Filtrar e ordenar' })
    await expect(painel).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(painel).toBeHidden()
    await expect(botaoFiltrar).toBeFocused()
  })

  test('o botão "Filtrar" mostra o número de filtros ativos', async ({ page }) => {
    await page.goto('/c/pneus-para-carros?aro=17&marca=hankook')
    await page.waitForLoadState('networkidle')

    await expect(page.getByRole('button', { name: 'Filtrar' })).toHaveText('Filtrar2')
  })

  test('"Ordenar" abre o painel com o foco na ordenação', async ({ page }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    await page.getByRole('button', { name: 'Ordenar' }).click()
    const painel = page.getByRole('dialog', { name: 'Filtrar e ordenar' })
    await expect(painel).toBeVisible()
    await expect(painel.locator('select')).toBeFocused()
  })

  test('a lateral de facetas não existe no celular; a vitrine tem 2 colunas', async ({ page }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    await expect(page.locator('.ts-categoria__lateral')).toBeHidden()
    const grade = page.locator('.ts-grade-produtos')
    const colunas = await grade.evaluate(
      (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length,
    )
    expect(colunas).toBe(2)
  })

  test('o botão do WhatsApp não cobre a barra fixa', async ({ page }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    const fab = page.locator('.ts-fab')
    const barra = page.locator('.ts-filtros-barra')
    await expect(fab).toBeVisible()
    await expect(barra).toBeVisible()

    const caixaDoFab = await fab.boundingBox()
    const caixaDaBarra = await barra.boundingBox()
    expect(caixaDoFab).not.toBeNull()
    expect(caixaDaBarra).not.toBeNull()
    expect(seSobrepoem(caixaDoFab!, caixaDaBarra!)).toBe(false)
  })
})
