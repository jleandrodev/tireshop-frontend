import { expect, test } from '@playwright/test'
import { carregarImagensPreguicosas, conferirInvariantes } from './_invariantes'
import {
  botaoDoCarrinho,
  esperarCarrinhoCarregado,
  minicart,
  NOME_DO_3084,
  prepararCarrinho,
} from './_carrinho'

// T-0613 · REQ-06-03, REQ-06-07, REQ-06-09, REQ-06-10, REQ-06-13, REQ-06-14: o carrinho de ponta
// a ponta, no computador (1440 px) e no celular (390 px), contra o mock.

async function abrirComUmItem(page: import('@playwright/test').Page, quantidade = 1) {
  await prepararCarrinho(page, [{ produtoId: '3084', quantidade }])
  await page.goto('/')
  await esperarCarrinhoCarregado(page)
  await botaoDoCarrinho(page).click()
  await expect(minicart(page)).toBeVisible()
}

function texto(page: import('@playwright/test').Page) {
  return minicart(page).locator('.ts-minicart__rodape')
}

test.describe('carrinho de ponta a ponta', () => {
  test('CA-06-02: "Pôr mais um" leva a 2, com R$ 1.005,10 à vista e R$ 1.058,00 em 12x', async ({
    page,
  }) => {
    await abrirComUmItem(page)

    await minicart(page).getByRole('button', { name: 'Pôr mais um' }).click()

    await expect(minicart(page).locator('output')).toHaveText('2')
    await expect(texto(page)).toContainText(/R\$\s1\.005,10/)
    await expect(texto(page)).toContainText(/R\$\s1\.058,00 em até 12x sem juros/)
    await expect(botaoDoCarrinho(page)).toHaveAttribute('aria-label', 'Carrinho, 2 pneus')
  })

  test('CA-06-03: "Pôr mais um" trava em 8, com o foco ainda no seletor', async ({ page }) => {
    await abrirComUmItem(page, 7)
    const seletor = minicart(page).getByRole('group', { name: `Quantidade de ${NOME_DO_3084}` })

    await seletor.getByRole('button', { name: 'Pôr mais um' }).click()

    await expect(seletor.locator('output')).toHaveText('8')
    await expect(seletor.getByRole('button', { name: 'Pôr mais um' })).toBeDisabled()
    await expect(seletor.getByRole('button', { name: 'Tirar um' })).toBeFocused()
  })

  test('CA-06-03: com 1, "Tirar um" está travado', async ({ page }) => {
    await abrirComUmItem(page, 1)

    await expect(minicart(page).getByRole('button', { name: 'Tirar um' })).toBeDisabled()
    await expect(minicart(page).getByRole('button', { name: 'Pôr mais um' })).toBeEnabled()
  })

  test('CA-06-05: "Remover" avisa, mostra o vazio e o cabeçalho diz "Carrinho, vazio"', async ({
    page,
  }) => {
    await abrirComUmItem(page)

    await minicart(page)
      .getByRole('button', { name: `Remover ${NOME_DO_3084}` })
      .click()

    await expect(minicart(page).locator('.ts-minicart__aviso')).toHaveText(
      'Pneu removido do carrinho.',
    )
    await expect(minicart(page)).toContainText('Seu carrinho está vazio.')
    await expect(minicart(page).getByRole('button', { name: 'Buscar pela medida' })).toBeVisible()
    await expect(botaoDoCarrinho(page)).toHaveAttribute('aria-label', 'Carrinho, vazio')
  })

  test('CA-06-07: com a alteração respondendo 500, a quantidade volta e o erro aparece', async ({
    page,
  }) => {
    await abrirComUmItem(page, 2)
    await page.route('**/api/mock/carrinho/itens/3084', (rota) =>
      rota.fulfill({ status: 500, contentType: 'application/problem+json', body: '{}' }),
    )

    await minicart(page).getByRole('button', { name: 'Pôr mais um' }).click()

    await expect(minicart(page).getByRole('alert')).toBeVisible()
    await expect(minicart(page).locator('output')).toHaveText('2')
    await expect(texto(page)).toContainText(/R\$\s1\.005,10/)
  })

  test('CA-06-08: depois de recarregar e trocar de página a contagem volta; nada no storage', async ({
    page,
  }) => {
    await abrirComUmItem(page, 2)

    await page.reload()
    await esperarCarrinhoCarregado(page)
    await expect(botaoDoCarrinho(page)).toHaveAttribute('aria-label', 'Carrinho, 2 pneus')
    await page.goto('/c/225-45-r17')
    await esperarCarrinhoCarregado(page)
    await expect(botaoDoCarrinho(page)).toHaveAttribute('aria-label', 'Carrinho, 2 pneus')

    const chaves = await page.evaluate(() => [
      ...Object.keys(localStorage),
      ...Object.keys(sessionStorage),
    ])
    expect(chaves.filter((chave) => /carrinho/i.test(chave))).toEqual([])
  })

  test('o foco fica preso no minicart; clique fora fecha', async ({ page }) => {
    await abrirComUmItem(page)

    for (let i = 0; i < 12; i++) await page.keyboard.press('Tab')
    const focoDentro = await minicart(page).evaluate((el) => el.contains(document.activeElement))
    expect(focoDentro).toBe(true)

    // A gaveta entra deslizando (0,24 s): medida no meio da animação, o ponto "fora" cai dentro
    // dela quando ela termina de entrar (falhava no CI, mais lento). Mede-se com ela parada.
    await minicart(page).evaluate((el) =>
      Promise.all(el.getAnimations().map((animacao) => animacao.finished)),
    )
    const caixa = await minicart(page).boundingBox()
    if (!caixa) throw new Error('minicart sem caixa')
    await page.mouse.click(Math.max(1, caixa.x - 10), caixa.y + 10)
    await expect(minicart(page)).toBeHidden()
  })

  test('em 390 px o minicart cabe sem rolagem horizontal, com botões de 44 px', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'celular', 'só no celular')
    await abrirComUmItem(page)

    const larguras = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ])
    expect(larguras[0]).toBeLessThanOrEqual(larguras[1] ?? 0)
    const botoes = minicart(page).locator('button:visible')
    for (const botao of await botoes.all()) {
      const caixa = await botao.boundingBox()
      expect(Math.min(caixa?.width ?? 0, caixa?.height ?? 0)).toBeGreaterThanOrEqual(44)
    }
  })

  test('os invariantes passam com o minicart aberto e com itens', async ({ page }) => {
    test.slow()
    // T-0915: a Home tem conteúdo abaixo da dobra desde o módulo 09; as imagens `lazy` carregam
    // antes de abrir o minicart.
    await prepararCarrinho(page, [{ produtoId: '3084', quantidade: 2 }])
    await page.goto('/')
    await esperarCarrinhoCarregado(page)
    await carregarImagensPreguicosas(page)
    await botaoDoCarrinho(page).click()
    await expect(minicart(page)).toBeVisible()

    await conferirInvariantes(page)
  })
})
