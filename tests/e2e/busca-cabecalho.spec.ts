import { expect, test } from '@playwright/test'

// T-0511 · REQ-05-11 (CA-05-08): a busca por medida do cabeçalho (`BuscaPorMedida`, T-0206),
// contra o mock, nos dois tamanhos (computador e celular) — o layout padrão (`app/layouts/
// default.vue`) liga o `buscar` dela a `useBuscaPneu().buscarPorTexto`.

test.describe('busca por medida do cabeçalho', () => {
  test('CA-05-08: "225/45R17" e Enter levam a /c/225-45-r17', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    await page.locator('#busca-por-medida').fill('225/45R17')
    await page.locator('#busca-por-medida').press('Enter')

    await expect(page).toHaveURL('/c/225-45-r17')
  })

  test('"225 45 17" e o clique no botão "Buscar" levam à mesma página', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    await page.locator('#busca-por-medida').fill('225 45 17')
    await page.getByRole('button', { name: 'Buscar', exact: true }).click()

    await expect(page).toHaveURL('/c/225-45-r17')
  })

  test('"pneu barato" não muda de página e mostra a mensagem de erro', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    await page.locator('#busca-por-medida').fill('pneu barato')
    await page.locator('#busca-por-medida').press('Enter')

    await expect(page).toHaveURL('/')
    await expect(
      page.getByText('Digite a medida como está no pneu, por exemplo 225/45R17.'),
    ).toBeVisible()
  })

  test('a mensagem está ligada ao campo por aria-describedby, e o campo fica com aria-invalid', async ({
    page,
  }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    const campo = page.locator('#busca-por-medida')
    await campo.fill('pneu barato')
    await campo.press('Enter')

    await expect(campo).toHaveAttribute('aria-invalid', 'true')
    const idDaMensagem = await campo.getAttribute('aria-describedby')
    expect(idDaMensagem).toBeTruthy()
    await expect(page.locator(`#${idDaMensagem}`)).toHaveText(
      'Digite a medida como está no pneu, por exemplo 225/45R17.',
    )
  })

  test('corrigir o texto e buscar de novo limpa a mensagem', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    const campo = page.locator('#busca-por-medida')
    await campo.fill('pneu barato')
    await campo.press('Enter')
    await expect(page.getByText('Digite a medida como está no pneu')).toBeVisible()

    await campo.fill('225/45R17')
    await campo.press('Enter')

    await expect(page).toHaveURL('/c/225-45-r17')
    await expect(page.getByText('Digite a medida como está no pneu')).not.toBeVisible()
  })

  test('com /busca/medidas falhando, "225/45R17" ainda leva à categoria', async ({ page }) => {
    await page.route('**/api/mock/busca/medidas', (rota) =>
      rota.fulfill({ status: 500, contentType: 'application/json', body: '{}' }),
    )
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    await page.locator('#busca-por-medida').fill('225/45R17')
    await page.locator('#busca-por-medida').press('Enter')

    await expect(page).toHaveURL('/c/225-45-r17')
  })
})
