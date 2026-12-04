import { expect, test, type Page } from '@playwright/test'

// T-1715 · REQ-17-01..REQ-17-05 (CA-17-01..CA-17-05): o consentimento e a medição de ponta a
// ponta. O ambiente de teste não tem `NUXT_PUBLIC_GTM_ID`: confere-se o `dataLayer`.

const AVISO = '[aria-label="Aviso de cookies"]'
const TERCEIROS = /googletagmanager|google-analytics|doubleclick|facebook|clarity|criteo/

type Entrada = Record<string, unknown>

async function abrir(page: Page, caminho: string): Promise<void> {
  await page.goto(caminho)
  await page.waitForLoadState('networkidle')
}

/** O `dataLayer` em forma comparável: o `gtag` empurra um objeto `arguments`. */
async function camada(page: Page): Promise<Entrada[]> {
  return page.evaluate(() =>
    JSON.parse(JSON.stringify((window as unknown as { dataLayer?: unknown[] }).dataLayer ?? [])),
  )
}

const eventos = async (page: Page) =>
  (await camada(page)).flatMap((entrada) => (entrada.event ? [String(entrada.event)] : []))

async function aceitar(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Aceitar' }).click()
  await expect(page.locator(AVISO)).toBeHidden()
}

test('CA-17-01: recusar não mede nada, não chama terceiros e não volta a perguntar', async ({
  page,
}) => {
  const pedidos: string[] = []
  page.on('request', (pedido) => pedidos.push(pedido.url()))
  await abrir(page, '/p/3084')

  await page.getByRole('button', { name: 'Recusar' }).click()
  await abrir(page, '/c/pneus-para-carros')

  await expect(page.locator(AVISO)).toBeHidden()
  expect(await camada(page)).toEqual([])
  expect(pedidos.filter((url) => TERCEIROS.test(new URL(url).hostname))).toEqual([])
})

test('antes da escolha, nada é medido', async ({ page }) => {
  await abrir(page, '/')

  await expect(page.locator(AVISO)).toBeVisible()
  expect(await camada(page)).toEqual([])
})

test('CA-17-02: aceitar concede o consentimento e mede a página e a navegação', async ({
  page,
}) => {
  await abrir(page, '/c/pneus-para-carros?utm_source=x')
  await aceitar(page)

  await expect.poll(() => eventos(page)).toContain('page_view')
  const primeira = await camada(page)
  expect(primeira[0]).toMatchObject({ 0: 'consent', 1: 'default' })
  expect(primeira[1]).toMatchObject({ 0: 'consent', 1: 'update' })
  expect(primeira.find((entrada) => entrada.event === 'page_view')).toMatchObject({
    page_path: '/c/pneus-para-carros?utm_source=x',
  })

  // O link do card troca de documento: segurar a navegação deixa o `dataLayer` desta página à vista.
  await page.evaluate(() => document.addEventListener('click', (e) => e.preventDefault()))
  await page.locator('.ts-card__nome a').first().click()
  await expect.poll(() => eventos(page)).toContain('select_item')
})

test('CA-17-03: comprar mede add_to_cart com o preço', async ({ page }) => {
  await abrir(page, '/p/3084')
  await aceitar(page)
  await abrir(page, '/p/3084')
  await expect.poll(() => eventos(page)).toContain('view_item')

  await page
    .locator('.ts-compra')
    .first()
    .getByRole('button', { name: /Comprar/ })
    .click()

  await expect.poll(() => eventos(page)).toContain('add_to_cart')
  const compra = (await camada(page)).find((entrada) => entrada.event === 'add_to_cart')
  expect(compra).toMatchObject({ ecommerce: { currency: 'BRL', items: [{ item_id: '3084' }] } })
})

test('CA-17-04: o endereço medido não leva número de pedido nem destino de volta', async ({
  page,
}) => {
  await abrir(page, '/')
  await aceitar(page)
  await abrir(page, '/entrar?voltar=/minha-conta/pedidos/TS-100377')

  await expect.poll(() => eventos(page)).toContain('page_view')
  const texto = JSON.stringify(await camada(page))
  expect(texto).not.toContain('TS-100377')
  expect(texto).not.toContain('voltar')
})

test('CA-17-05: "Preferências de cookies" reabre a pergunta, também na loja', async ({ page }) => {
  await abrir(page, '/lojas/curitiba')
  await expect(page.locator(AVISO)).toBeVisible()
  await expect(page.locator(`${AVISO} .ts-btn--acao`)).toHaveCount(0)
  await page.getByRole('button', { name: 'Recusar' }).click()

  await page.getByRole('button', { name: 'Preferências de cookies' }).click()

  await expect(page.locator(AVISO)).toBeVisible()
})
