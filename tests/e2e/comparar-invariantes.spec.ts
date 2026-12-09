import { expect, test, type Page } from '@playwright/test'
import { minicart } from './_carrinho'
import {
  abrirComparar,
  caixaDe,
  colunas,
  etiquetas,
  itensDaLista,
  NOME_DO_4223,
  urlComP,
} from './_comparar'
import { conferirInvariantes } from './_invariantes'
import { abrirProduto, rolarAteOFim } from './_produto'

// T-0815 · REQ-08-06, REQ-08-13, REQ-08-15: o Comparar passa nos invariantes comuns e nas regras de
// `_comparar` do tools/hifi/verify.py, nos dois tamanhos; as entradas (produto e rodapé) e o fluxo
// completo no celular.

const TRES = ['3084', '3026', '4223'] as const

/** Rola o bloco da tabela até o fim e volta, para as imagens `lazy` das colunas à direita (fora
 *  da tela no celular) carregarem antes de conferir as imagens. */
async function carregarTudo(page: Page): Promise<void> {
  const rolagem = page.locator('.ts-comparar__rolagem')
  if ((await rolagem.count()) > 0) {
    await rolagem.evaluate((el) => el.scrollTo({ left: el.scrollWidth }))
    await page.waitForTimeout(100)
    await rolagem.evaluate((el) => el.scrollTo({ left: 0 }))
  }
  await rolarAteOFim(page)
}

for (const [caso, ids] of [
  ['com 3 pneus', TRES],
  ['com 1 pneu (menos de 2)', ['3084']],
  ['sem nenhum', []],
] as const) {
  test(`conferirInvariantes(page) passa ${caso}`, async ({ page }) => {
    test.slow()
    await abrirComparar(page, ids)
    await carregarTudo(page)

    await expect(conferirInvariantes(page)).resolves.toBeUndefined()
  })
}

test('regras de _comparar: 2 a 4 colunas, primeira coluna fixa, melhor valor, INMETRO, 5 filtros, lista com 2 ou mais, etiquetas = colunas', async ({
  page,
}) => {
  await abrirComparar(page, TRES)

  const quantas = await colunas(page).count()
  expect(quantas).toBeGreaterThanOrEqual(2)
  expect(quantas).toBeLessThanOrEqual(4)
  expect(
    await page
      .locator('table.ts-comp tbody th.ts-comp__rot')
      .first()
      .evaluate((el) => getComputedStyle(el).position),
  ).toBe('sticky')
  expect(await page.locator('td.ts-comp__melhor').count()).toBeGreaterThanOrEqual(1)
  await expect(page.locator('tr[data-linha="inmetro"] img')).toHaveCount(3)
  await expect(page.locator('.ts-seletor__filtros select')).toHaveCount(5)
  expect(await itensDaLista(page).count()).toBeGreaterThanOrEqual(2)
  await expect(etiquetas(page)).toHaveCount(quantas)
})

test.describe('em 390 px', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'celular', 'só no celular')
  })

  test('CA-08-10: só a tabela rola, a coluna dos rótulos fica parada, botões com 44 px, sem rolagem da página', async ({
    page,
  }) => {
    await abrirComparar(page, TRES)
    const rolagem = page.locator('.ts-comparar__rolagem')
    const rotulo = page.locator('tr[data-linha="medida"] th.ts-comp__rot')
    await rolagem.scrollIntoViewIfNeeded()
    const antes = (await rotulo.boundingBox())!

    const rolou = await rolagem.evaluate((el) => {
      el.scrollLeft = 200
      return el.scrollLeft
    })

    expect(rolou).toBeGreaterThan(0)
    const depois = (await rotulo.boundingBox())!
    expect(Math.abs(depois.x - antes.x)).toBeLessThanOrEqual(1)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      ),
    ).toBe(false)
    const alturas = await page
      .locator('table.ts-comp .ts-btn, table.ts-comp .ts-comp__remover')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))
    expect(alturas.length).toBeGreaterThanOrEqual(9)
    for (const altura of alturas) expect(altura).toBeGreaterThanOrEqual(44)
  })

  test('fluxo completo: produto 3084 → Comparar → marcar o Firestone → "Só as diferenças" → Comprar o Firestone', async ({
    page,
  }) => {
    await abrirProduto(page, '3084')
    await page
      .locator('.ts-compra')
      .getByRole('link', { name: 'Comparar com outros pneus' })
      .click()
    await expect(page).toHaveURL(/\/comparar\?p=3084$/)
    await page.waitForLoadState('networkidle')

    await caixaDe(page, /Firestone F-700\+/).check()
    await expect(colunas(page)).toHaveCount(2)
    await page.getByLabel('Só as diferenças').check()
    await expect(page.locator('tr[data-linha="medida"]')).toHaveCount(0)
    await page.getByRole('button', { name: `Comprar ${NOME_DO_4223}`, exact: true }).click()

    await expect(minicart(page)).toBeVisible()
    await expect(minicart(page).locator('.ts-minicart__item')).toContainText('Firestone F-700+')
  })
})

test.describe('em 1440 px', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'computador', 'só no computador')
  })

  test('o acordeão "Para decidir" tem desvio de centro de até 2 px', async ({ page }) => {
    await abrirComparar(page, TRES)

    const [ajuda, pagina] = await Promise.all([
      page.locator('.ts-comparar__ajuda').boundingBox(),
      page.locator('.ts-comparar').boundingBox(),
    ])
    expect(
      Math.abs(ajuda!.x + ajuda!.width / 2 - (pagina!.x + pagina!.width / 2)),
    ).toBeLessThanOrEqual(2)
  })
})

test('CA-08-12: nenhum card da listagem tem caixa "Comparar", e não existe bandeja', async ({
  page,
}) => {
  await page.goto('/c/pneus-para-carros')

  const cards = page.locator('.ts-card')
  expect(await cards.count()).toBeGreaterThan(0)
  await expect(cards.getByText(/Comparar/)).toHaveCount(0)
  await expect(cards.locator('input[type="checkbox"]')).toHaveCount(0)
  await expect(page.locator('[class*="bandeja"]')).toHaveCount(0)
})

test('entradas: "Comparar com outros pneus" do 3084 abre /comparar?p=3084 com ele marcado; "Comparar pneus" do rodapé abre /comparar', async ({
  page,
}) => {
  await abrirProduto(page, '3084')
  await page.locator('.ts-compra').getByRole('link', { name: 'Comparar com outros pneus' }).click()

  await expect(page).toHaveURL(urlComP(['3084']))
  await page.waitForLoadState('networkidle')
  await expect(caixaDe(page, /Hankook Ventus Prime 2 K115/)).toBeChecked()

  await page.goto('/')
  const rodape = page.locator('footer').getByRole('link', { name: 'Comparar pneus' })
  await expect(rodape).toHaveAttribute('href', '/comparar')
})
