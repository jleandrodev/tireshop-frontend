import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { conferirInvariantes } from './_invariantes'

// T-1510 · REQ-15-01..REQ-15-05: as páginas de marca, os links que levam a elas e as URLs antigas.

const MARCAS = [
  'alliance',
  'apollo',
  'barum',
  'bridgestone',
  'continental',
  'cooper',
  'firestone',
  'fortune',
  'galaxy',
  'general-tire',
  'goodyear',
  'hankook',
  'nexen',
  'pirelli',
  'prinx',
  'vredestein',
  'yokohama',
]

const REGRAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

test.describe('marcas: servidor', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'computador', 'pedidos HTTP: uma vez basta')
  })

  // O sitemap só existe em ambiente indexável: as marcas nele são conferidas em
  // `server/routes/sitemap.xml.spec.ts`, e o `noindex` em `metadados-da-categoria.spec.ts`.
  test('as 17 marcas respondem 200', async ({ request }) => {
    for (const slug of MARCAS) {
      expect((await request.get(`/c/${slug}`)).status(), slug).toBe(200)
    }
  })

  test('CA-15-04: a URL antiga da marca responde 301 e mantém a consulta', async ({ request }) => {
    const resposta = await request.get('/3/37/Barum-by-Continental?utm_source=x', {
      maxRedirects: 0,
    })

    expect(resposta.status()).toBe(301)
    expect(resposta.headers()['location']).toBe('/c/barum?utm_source=x')
  })

  test('marca que não vendemos continua sem página', async ({ request }) => {
    expect((await request.get('/3/47/Constellation', { maxRedirects: 0 })).status()).toBe(404)
  })

  test('CA-15-02: marca sem pneus tem estado próprio no HTML do servidor', async ({ request }) => {
    const html = await (await request.get('/c/pirelli')).text()

    expect(html).toContain('Ainda não há pneus Pirelli no site')
    expect(html).toContain('Falar no WhatsApp')
  })
})

test('a página de marca sem pneus passa nos invariantes e no axe', async ({ page }) => {
  test.slow()
  await page.goto('/c/pirelli')
  await page.waitForLoadState('networkidle')

  await expect(page.locator('h1')).toHaveText('Pneus Pirelli')
  await conferirInvariantes(page)
  const axe = await new AxeBuilder({ page })
    .options({ iframes: false, runOnly: { type: 'tag', values: REGRAS } })
    .analyze()
  expect(axe.violations.map((violacao) => violacao.id)).toEqual([])
})

test('CA-15-03: o menu e o carrossel da Home levam à página da marca', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const celular = testInfo.project.name === 'celular'

  if (celular) {
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    const gaveta = page.getByRole('dialog', { name: 'Menu' })
    await gaveta.locator('.ts-menu__marcas > summary').click()
    await gaveta.getByRole('link', { name: 'Alliance', exact: true }).click()
  } else {
    await page.locator('.ts-mega summary', { hasText: 'Marcas' }).click()
    await page.getByRole('link', { name: 'Pneus Alliance' }).click()
  }
  await expect(page).toHaveURL(/\/c\/alliance$/)

  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await expect(page.locator('#marcas a.ts-marca')).toHaveCount(MARCAS.length)
  await page.locator('#marcas a.ts-marca').first().click()
  await expect(page).toHaveURL(/\/c\/alliance$/)
})

test('CA-15-05: "Oficinas Conveniadas" não está no menu principal', async ({ page }) => {
  await page.goto('/')

  await expect(page.locator('.ts-nav')).not.toContainText('Oficinas Conveniadas')
})
