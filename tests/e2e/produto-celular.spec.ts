import { expect, test, type Page } from '@playwright/test'
import { botaoDoCarrinho, minicart } from './_carrinho'
import { abrirProduto, corDoToken, texto } from './_produto'

// Módulo 04 · a página de produto no celular (390 px). T-0428 (barra fixa e Comprar) e T-0429
// (sem estoque: sem barra, WhatsApp no lugar normal).

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'celular', 'só roda no projeto celular (390px)')
})

function barra(page: Page) {
  return page.locator('.ts-barra-compra')
}

function seCruzam(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

test.describe('T-0428 · barra de compra no celular', () => {
  test('CA-04-10: a barra fica fixa no pé, com "R$ 529,00" e "12x de R$ 44,08 · R$ 502,55 à vista"', async ({
    page,
  }) => {
    await abrirProduto(page, '3084')
    await page.evaluate(() => window.scrollTo(0, 1500))

    await expect(barra(page)).toBeVisible()
    expect(await barra(page).evaluate((el) => getComputedStyle(el).position)).toBe('fixed')
    expect(texto(await barra(page).locator('strong').innerText())).toBe('R$ 529,00')
    expect(texto(await barra(page).locator('span').innerText())).toBe(
      '12x de R$ 44,08 · R$ 502,55 à vista',
    )
    const caixa = (await barra(page).boundingBox())!
    const viewport = page.viewportSize()!
    expect(Math.round(caixa.y + caixa.height)).toBe(viewport.height)
  })

  test('o Comprar da barra adiciona a mesma quantidade escolhida no cartão', async ({ page }) => {
    await abrirProduto(page, '3084')
    const mais = page.locator('.ts-compra').getByRole('button', { name: 'Mais um pneu' })
    await mais.click()
    await mais.click()
    await expect(page.locator('.ts-compra output')).toHaveText('3')

    await barra(page).getByRole('button', { name: 'Comprar' }).click()

    await expect(minicart(page)).toBeVisible()
    await expect(minicart(page).locator('output')).toHaveText('3')
    await expect(botaoDoCarrinho(page)).toHaveAttribute('aria-label', 'Carrinho, 3 pneus')
  })

  test('o botão do WhatsApp fica acima da barra, sem sobrepor', async ({ page }) => {
    await abrirProduto(page, '3084')

    const [fab, caixaDaBarra] = await Promise.all([
      page.locator('a.ts-fab').boundingBox(),
      barra(page).boundingBox(),
    ])
    expect(fab).not.toBeNull()
    expect(seCruzam(fab!, caixaDaBarra!)).toBe(false)
    expect(fab!.y + fab!.height).toBeLessThanOrEqual(caixaDaBarra!.y)
  })

  test('o Comprar do cartão e o da barra têm o fundo do token de ação e pelo menos 44 px', async ({
    page,
  }) => {
    await page.goto('/p/3084')
    const token = await corDoToken(page, '--ts-acao')

    for (const botao of [
      page.locator('.ts-compra').getByRole('button', { name: 'Comprar', exact: true }),
      barra(page).getByRole('button', { name: 'Comprar' }),
    ]) {
      expect(await botao.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(token)
      expect((await botao.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
  })
})

test.describe('T-0429 · sem estoque no celular', () => {
  test('não há barra fixa e o WhatsApp fica na posição normal', async ({ page }) => {
    await abrirProduto(page, '4360')

    await expect(barra(page)).toHaveCount(0)
    expect(await page.evaluate(() => document.body.classList.contains('ts-tem-barra'))).toBe(false)
    const fab = (await page.locator('a.ts-fab').boundingBox())!
    const viewport = page.viewportSize()!
    expect(viewport.height - (fab.y + fab.height)).toBeLessThan(40)
  })

  test('CA-04-08 no celular: sem preço nem CEP, com o Avise-me', async ({ page }) => {
    await abrirProduto(page, '4360')

    await expect(page.locator('.ts-compra__precos')).toHaveCount(0)
    await expect(page.locator('.ts-cep')).toHaveCount(0)
    await expect(page.locator('.ts-compra form.ts-avise')).toBeVisible()
  })
})
