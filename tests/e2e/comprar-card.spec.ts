import { expect, test } from '@playwright/test'
import { botaoDoCarrinho, esperarCarrinhoCarregado, minicart, NOME_DO_3084 } from './_carrinho'

// T-0612 · REQ-06-08: o botão Comprar do card da listagem põe o pneu no carrinho, contra o mock.
// "Card sem estoque não tem Comprar" não está aqui: a listagem do mock nunca devolve produto sem
// estoque (server/utils/mock-catalogo.ts), e o caso já é coberto por CardProduto.spec.ts (T-0313).

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'computador', 'só roda no projeto computador (1440px)')
})

function comprar(page: import('@playwright/test').Page, nome: string) {
  return page.getByRole('button', { name: `Comprar ${nome}`, exact: true })
}

test.describe('Comprar no card', () => {
  test('CA-06-01: Comprar no 3084 abre o minicart com o aviso, um item, R$ 502,55 e "1 pneu"', async ({
    page,
  }) => {
    await page.goto('/c/225-45-r17')
    await esperarCarrinhoCarregado(page)

    await comprar(page, NOME_DO_3084).click()

    const painel = minicart(page)
    await expect(painel).toBeVisible()
    await expect(painel.locator('.ts-minicart__aviso')).toHaveText(`Adicionado: ${NOME_DO_3084}`)
    await expect(painel.locator('.ts-minicart__item')).toHaveCount(1)
    await expect(painel.locator('.ts-minicart__unit')).toContainText('502,55')
    await expect(botaoDoCarrinho(page)).toHaveAttribute('aria-label', 'Carrinho, 1 pneu')
  })

  test('CA-06-04: Comprar de novo no mesmo card soma na mesma linha (de 1 para 2)', async ({
    page,
  }) => {
    await page.goto('/c/225-45-r17')
    await esperarCarrinhoCarregado(page)

    await comprar(page, NOME_DO_3084).click()
    await minicart(page).getByRole('button', { name: 'Continuar comprando' }).click()
    await expect(botaoDoCarrinho(page)).toHaveAttribute('aria-label', 'Carrinho, 1 pneu')
    await comprar(page, NOME_DO_3084).click()

    await expect(minicart(page).locator('.ts-minicart__item')).toHaveCount(1)
    await expect(minicart(page).locator('output')).toHaveText('2')
    await expect(botaoDoCarrinho(page)).toHaveAttribute('aria-label', 'Carrinho, 2 pneus')
  })

  test('Comprar em outro card acrescenta um segundo item', async ({ page }) => {
    await page.goto('/c/225-45-r17')
    await esperarCarrinhoCarregado(page)
    const botoes = page.locator('.ts-card').getByRole('button', { name: /^Comprar / })

    await botoes.nth(0).click()
    await minicart(page).getByRole('button', { name: 'Continuar comprando' }).click()
    await expect(botaoDoCarrinho(page)).toHaveAttribute('aria-label', 'Carrinho, 1 pneu')
    await botoes.nth(1).click()

    await expect(minicart(page).locator('.ts-minicart__item')).toHaveCount(2)
  })

  test('CA-06-09: "Continuar comprando" fecha e devolve o foco ao Comprar usado', async ({
    page,
  }) => {
    await page.goto('/c/225-45-r17')
    await esperarCarrinhoCarregado(page)

    await comprar(page, NOME_DO_3084).click()
    await minicart(page).getByRole('button', { name: 'Continuar comprando' }).click()

    await expect(minicart(page)).toBeHidden()
    await expect(comprar(page, NOME_DO_3084)).toBeFocused()
  })

  test('o botão Comprar usa o fundo do token --ts-acao', async ({ page }) => {
    await page.goto('/c/225-45-r17')

    const botao = comprar(page, NOME_DO_3084)
    const [fundo, token] = await botao.evaluate((el) => [
      getComputedStyle(el).backgroundColor,
      (() => {
        const prova = document.createElement('span')
        prova.style.backgroundColor = 'var(--ts-acao)'
        document.body.appendChild(prova)
        const cor = getComputedStyle(prova).backgroundColor
        prova.remove()
        return cor
      })(),
    ])
    expect(fundo).toBe(token)
  })
})
