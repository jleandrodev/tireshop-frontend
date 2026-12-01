import { expect, test } from '@playwright/test'
import { carregarImagensPreguicosas, conferirInvariantes } from './_invariantes'
import { botaoDoCarrinho, esperarCarrinhoCarregado, minicart, prepararCarrinho } from './_carrinho'

// T-0611 · REQ-06-11, REQ-06-12, REQ-06-14, REQ-06-15: o layout padrão mostra a contagem e monta
// o minicart, contra o mock.

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'computador', 'só roda no projeto computador (1440px)')
})

test.describe('minicart no layout padrão', () => {
  test('o HTML do servidor não traz número nem chama /carrinho; depois, "Carrinho, vazio"', async ({
    page,
  }) => {
    const chamadasNoServidor: string[] = []
    page.on('request', (requisicao) => {
      if (requisicao.url().includes('/api/mock/carrinho')) chamadasNoServidor.push(requisicao.url())
    })
    const resposta = await page.goto('/')
    const html = (await resposta?.text()) ?? ''

    expect(html).not.toContain('ts-header__qtd')
    expect(chamadasNoServidor).toHaveLength(0)
    await expect(botaoDoCarrinho(page)).toHaveAttribute('aria-label', 'Carrinho, vazio')
  })

  test('com dois itens já na sessão, o botão mostra 2 e diz "Carrinho, 2 pneus"', async ({
    page,
  }) => {
    await prepararCarrinho(page, [{ produtoId: '3084', quantidade: 2 }])

    await page.goto('/')

    await expect(botaoDoCarrinho(page)).toHaveAttribute('aria-label', 'Carrinho, 2 pneus')
    await expect(botaoDoCarrinho(page).locator('.ts-header__qtd')).toHaveText('2')
  })

  test('o botão do carrinho abre o minicart sem aviso; Esc fecha e devolve o foco ao botão', async ({
    page,
  }) => {
    await page.goto('/')
    await esperarCarrinhoCarregado(page)

    await botaoDoCarrinho(page).click()
    await expect(minicart(page)).toBeVisible()
    await expect(minicart(page).locator('.ts-minicart__aviso')).toHaveText('')

    await page.keyboard.press('Escape')
    await expect(minicart(page)).toBeHidden()
    await expect(botaoDoCarrinho(page)).toBeFocused()
  })

  test('CA-06-06: "Buscar pela medida" numa página com filtro foca o campo Largura', async ({
    page,
  }) => {
    await page.goto('/c/225-45-r17')
    await esperarCarrinhoCarregado(page)

    await botaoDoCarrinho(page).click()
    await minicart(page).getByRole('button', { name: 'Buscar pela medida' }).click()

    await expect(minicart(page)).toBeHidden()
    await expect(page.locator('#m-largura')).toBeFocused()
  })

  test('CA-06-06: numa página sem filtro, foca "Busca por Medida" do cabeçalho', async ({
    page,
  }) => {
    // T-0913: a Home ganhou o filtro completo (`#m-largura`) no módulo 09; a página de produto só
    // tem o filtro compacto (`#c-largura`), então o foco vai para a busca do cabeçalho.
    await page.goto('/p/3084')
    await esperarCarrinhoCarregado(page)

    await botaoDoCarrinho(page).click()
    await minicart(page).getByRole('button', { name: 'Buscar pela medida' }).click()

    await expect(minicart(page)).toBeHidden()
    await expect(page.locator('#busca-por-medida')).toBeFocused()
  })

  test('com /carrinho falhando, a página funciona e o minicart mostra "Tentar de novo"', async ({
    page,
  }) => {
    await page.route('**/api/mock/carrinho', (rota) =>
      rota.fulfill({ status: 500, contentType: 'application/problem+json', body: '{}' }),
    )
    await page.goto('/')
    await expect(page.locator('h1')).toBeVisible()
    await esperarCarrinhoCarregado(page)

    await botaoDoCarrinho(page).click()

    await expect(minicart(page).getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
  })

  test('os invariantes passam com o minicart fechado e aberto', async ({ page }) => {
    // Percorre cada controle da página duas vezes (fechado e aberto): sob a suíte em paralelo,
    // passa dos 30 s padrão.
    test.slow()
    await prepararCarrinho(page, [{ produtoId: '3084', quantidade: 1 }])
    await page.goto('/')
    await esperarCarrinhoCarregado(page)
    await carregarImagensPreguicosas(page)
    await conferirInvariantes(page)

    await botaoDoCarrinho(page).click()
    await expect(minicart(page)).toBeVisible()
    await conferirInvariantes(page)
  })
})
