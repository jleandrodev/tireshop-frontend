import { expect, test, type Page } from '@playwright/test'
import { minicart } from './_carrinho'
import { conferirInvariantes } from './_invariantes'
import { abrirProduto, rolarAteOFim, texto } from './_produto'

// T-0431 · REQ-04-01, REQ-04-11, REQ-04-12, REQ-04-18, REQ-04-19, REQ-04-20: a página de produto
// passa nos invariantes comuns e nas regras de `_produto` do tools/hifi/verify.py, nos dois
// tamanhos, nos produtos 3084 (comum), 3016 (giro) e 4360 (sem estoque).

const PRODUTOS = ['3084', '3016', '4360'] as const

function eComputador(page: Page): boolean {
  return (page.viewportSize()?.width ?? 0) >= 900
}

for (const id of PRODUTOS) {
  test.describe(`produto ${id}`, () => {
    test('conferirInvariantes(page) passa', async ({ page }) => {
      test.slow()
      await abrirProduto(page, id)
      await rolarAteOFim(page)

      await expect(conferirInvariantes(page)).resolves.toBeUndefined()
    })

    test('regras de _produto: sem banner nem faixa global; filtro compacto; âncoras com destino; H1 no cartão; estrelas ancoradas; 4 cards nas alternativas', async ({
      page,
    }) => {
      await abrirProduto(page, id)

      await expect(page.locator('.ts-banner')).toHaveCount(0)
      await expect(page.locator('#avaliacoes')).toHaveCount(0)
      const filtro = (await page.locator('.ts-filtro-compacto').boundingBox())!
      if (eComputador(page)) expect(filtro.height).toBeLessThanOrEqual(80)
      for (const href of await page
        .locator('.ts-ancoras a')
        .evaluateAll((as) => as.map((a) => a.getAttribute('href')))) {
        await expect(page.locator(href!)).toHaveCount(1)
      }
      await expect(page.locator('h1')).toHaveCount(1)
      await expect(page.locator('.ts-compra h1')).toHaveCount(1)
      await expect(page.locator('.ts-compra a.ts-produto__nota')).toHaveAttribute(
        'href',
        '#avaliacoes-produto',
      )
      await expect(page.locator('#alternativas .ts-card')).toHaveCount(4)
    })
  })
}

test('com 360°, a miniatura do giro está ativa', async ({ page }) => {
  await abrirProduto(page, '3016')

  await expect(page.locator('.ts-galeria__mini').first()).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.ts-galeria__mini').first()).toContainText('360°')
})

test('sem estoque: nenhum preço, nenhum CEP, Avise-me presente', async ({ page }) => {
  await abrirProduto(page, '4360')

  expect(texto(await page.locator('.ts-produto').innerText())).not.toMatch(/R\$\s?\d/)
  await expect(page.locator('.ts-cep')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Avise-me' })).toBeVisible()
})

test.describe('em 1440 px', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'computador', 'só no computador')
  })

  test('razão de fonte dos dois preços até 1,25 e descrição com desvio de centro até 2 px', async ({
    page,
  }) => {
    await abrirProduto(page, '3084')

    const tamanhos = await page
      .locator('.ts-compra__preco strong')
      .evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).fontSize)))
    expect(Math.max(...tamanhos) / Math.min(...tamanhos)).toBeLessThanOrEqual(1.25)
    const [descricao, container] = await Promise.all([
      page.locator('#descricao').boundingBox(),
      page.locator('.ts-produto').boundingBox(),
    ])
    expect(
      Math.abs(descricao!.x + descricao!.width / 2 - (container!.x + container!.width / 2)),
    ).toBeLessThanOrEqual(2)
  })
})

test.describe('em 390 px', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'celular', 'só no celular')
  })

  test('barra fixa só em estoque, "Ler mais" em largura total, WhatsApp sem cobrir a barra, sem rolagem horizontal', async ({
    page,
  }) => {
    await abrirProduto(page, '3084')

    expect(
      await page.locator('.ts-barra-compra').evaluate((el) => getComputedStyle(el).position),
    ).toBe('fixed')
    const [botao, descricao] = await Promise.all([
      page.locator('#descricao button').boundingBox(),
      page.locator('.ts-descricao').boundingBox(),
    ])
    expect(Math.abs(botao!.width - descricao!.width)).toBeLessThanOrEqual(1)
    const [fab, barra] = await Promise.all([
      page.locator('a.ts-fab').boundingBox(),
      page.locator('.ts-barra-compra').boundingBox(),
    ])
    expect(fab!.y + fab!.height).toBeLessThanOrEqual(barra!.y)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      ),
    ).toBe(false)

    await abrirProduto(page, '4360')
    await expect(page.locator('.ts-barra-compra')).toHaveCount(0)
  })

  test('fluxo completo: abrir o 3084, calcular o CEP 80010000, pôr 2 unidades e comprar', async ({
    page,
  }) => {
    await abrirProduto(page, '3084')

    const cartao = page.locator('.ts-compra')
    await cartao.getByLabel('CEP', { exact: true }).fill('80010000')
    await cartao.getByRole('button', { name: 'Calcular' }).click()
    await expect(cartao.locator('.ts-cep [role="status"]')).toHaveText(
      'Chega em 2 a 4 dias úteis · Frete calculado no carrinho',
    )
    await cartao.getByRole('button', { name: 'Mais um pneu' }).click()
    await expect(cartao.locator('.ts-cep [role="status"]')).toHaveText('')
    await page.locator('.ts-barra-compra').getByRole('button', { name: 'Comprar' }).click()

    await expect(minicart(page)).toBeVisible()
    await expect(minicart(page).locator('output')).toHaveText('2')
  })
})
