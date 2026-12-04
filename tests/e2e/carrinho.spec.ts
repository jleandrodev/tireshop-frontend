import { expect, test, type Page } from '@playwright/test'
import {
  botaoDoCarrinho,
  esperarCarrinhoCarregado,
  minicart,
  NOME_DO_3084,
  prepararCarrinho,
} from './_carrinho'
import { carregarImagensPreguicosas, conferirInvariantes } from './_invariantes'

// T-1443..T-1445 · REQ-14-13..REQ-14-15: a página /cart de ponta a ponta, no computador e no
// celular, contra o mock.

function noCelular(page: Page): boolean {
  return (page.viewportSize()?.width ?? 0) < 900
}

async function abrirCarrinho(page: Page): Promise<void> {
  await page.goto('/cart')
  await page.waitForLoadState('networkidle')
}

const linhas = (page: Page) => page.locator('.ts-carrinho__item')
const resumo = (page: Page) => page.locator('.ts-resumo')

test.describe('a página do carrinho (REQ-14-13)', () => {
  test('comprar um pneu e ir ao carrinho pelo minicart', async ({ page }) => {
    await page.goto('/')
    await esperarCarrinhoCarregado(page)
    await prepararCarrinho(page, [{ produtoId: '3084', quantidade: 2 }])
    await page.reload()
    await esperarCarrinhoCarregado(page)
    await botaoDoCarrinho(page).click()
    await minicart(page).getByRole('link', { name: 'Ir para o carrinho' }).click()

    await expect(page).toHaveURL(/\/cart$/)
    await expect(minicart(page)).toBeHidden()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Seu carrinho')
    await expect(linhas(page)).toHaveCount(1)
    await expect(linhas(page).getByRole('link', { name: NOME_DO_3084 })).toBeVisible()
  })

  test('fica fora do índice e o HTML do servidor não traz o carrinho de ninguém', async ({
    page,
  }) => {
    await prepararCarrinho(page, [{ produtoId: '3084', quantidade: 2 }])

    const resposta = await page.request.get('/cart')
    const html = await resposta.text()

    expect(html).toContain('noindex')
    expect(html).not.toContain('ts-carrinho__item')
  })

  test('mudar a quantidade traz o total novo da API; remover o último esvazia', async ({
    page,
  }) => {
    await prepararCarrinho(page, [{ produtoId: '3084', quantidade: 2 }])
    await abrirCarrinho(page)
    const total = resumo(page).locator('.ts-resumo__total strong')
    await expect(total).toBeVisible()
    const antes = await total.innerText()

    await linhas(page).getByRole('button', { name: 'Pôr mais um' }).click()

    await expect(linhas(page).locator('output')).toHaveText('3')
    await expect(total).not.toHaveText(antes)
    await expect(resumo(page)).toContainText(/em até 12x de R\$\s[\d.,]+ sem juros/)

    await linhas(page)
      .getByRole('button', { name: /^Remover / })
      .click()

    await expect(page.getByRole('heading', { name: 'Seu carrinho está vazio' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
    await expect(page.locator('#m-largura')).toBeVisible()
  })

  test('erro ao carregar mostra "Tentar de novo", que traz o carrinho', async ({ page }) => {
    await prepararCarrinho(page, [{ produtoId: '3084', quantidade: 1 }])
    await page.route('**/api/mock/carrinho', (rota) => rota.fulfill({ status: 500, body: '{}' }))
    await abrirCarrinho(page)
    await expect(page.getByText('Não foi possível carregar o carrinho').first()).toBeVisible()

    await page.unroute('**/api/mock/carrinho')
    await page.locator('.ts-carrinho__falha button').click()

    await expect(linhas(page)).toHaveCount(1)
  })
})

test.describe('frete do carrinho inteiro (REQ-14-14)', () => {
  test('um CEP calcula o frete de todos os itens numa chamada, sem guardar o CEP', async ({
    page,
  }) => {
    await prepararCarrinho(page, [
      { produtoId: '3084', quantidade: 4 },
      { produtoId: '3016', quantidade: 2 },
    ])
    const pedidos: string[] = []
    page.on('request', (pedido) => {
      if (pedido.url().includes('/frete/simulacoes')) pedidos.push(pedido.postData() ?? '')
    })
    await abrirCarrinho(page)

    await page.getByLabel('CEP', { exact: true }).fill('80010000')
    await page.getByRole('button', { name: 'Calcular', exact: true }).click()

    await expect(page.locator('.ts-cep__resultado')).toContainText('Chega em 2 a 4 dias úteis')
    await expect(resumo(page)).toContainText('Chega em 2 a 4 dias úteis')
    expect(pedidos).toHaveLength(1)
    expect(JSON.parse(pedidos[0]!).itens).toEqual([
      { produtoId: '3084', quantidade: 4 },
      { produtoId: '3016', quantidade: 2 },
    ])
    const guardado = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))
    expect(guardado).not.toContain('80010')

    // Mudou o pedido: o frete anterior não vale mais.
    await linhas(page).first().getByRole('button', { name: 'Tirar um' }).click()
    await expect(resumo(page)).toContainText('Calcule pelo CEP')
  })
})

test.describe('finalizar (REQ-14-15)', () => {
  test('sem checkout configurado, avisa e oferece o WhatsApp', async ({ page }) => {
    await prepararCarrinho(page, [{ produtoId: '3084', quantidade: 2 }])
    await abrirCarrinho(page)

    await resumo(page).getByRole('button', { name: 'Finalizar compra' }).click()

    const aviso = page.locator('.ts-resumo__aviso')
    await expect(aviso).toContainText('pagamento online ainda não está ligado')
    await expect(aviso).toBeFocused()
    await expect(aviso.getByRole('link')).toHaveAttribute('href', /wa\.me/)
  })

  test('no celular, o total e "Finalizar compra" ficam fixos no pé', async ({ page }) => {
    test.skip(!noCelular(page), 'a barra fixa é só do celular')
    await prepararCarrinho(page, [{ produtoId: '3084', quantidade: 2 }])
    await abrirCarrinho(page)

    const barra = page.getByRole('region', { name: 'Finalizar compra' })
    await expect(barra).toBeInViewport()
    await barra.getByRole('button', { name: 'Finalizar compra' }).click()

    await expect(page.locator('.ts-resumo__aviso')).toBeInViewport()
  })
})

test.describe('invariantes do carrinho', () => {
  for (const [nome, itens] of [
    ['vazio', []],
    ['com dois pneus', [{ produtoId: '3084', quantidade: 2 }]],
  ] as const) {
    test(nome, async ({ page }) => {
      const erros: string[] = []
      page.on('console', (m) => {
        if (/hydration/i.test(m.text())) erros.push(m.text())
      })
      await prepararCarrinho(page, itens)
      await abrirCarrinho(page)
      await carregarImagensPreguicosas(page)

      await conferirInvariantes(page)
      expect(erros).toEqual([])
    })
  }
})
