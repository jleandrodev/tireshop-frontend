import { expect, test, type Page } from '@playwright/test'
import { carregarImagensPreguicosas, conferirInvariantes } from './_invariantes'

// T-2109 · REQ-21-01, REQ-21-02, REQ-21-03, REQ-21-05, REQ-21-06, REQ-21-07: a landing page
// modelo (`/lp/modelo`), contra o mock, no computador (1440 px) e no celular (390 px). O conteúdo
// é buscado no servidor: a falha é simulada por `?_falha_pagina=500`, o parâmetro de
// desenvolvimento do plugin 12.conteudo.ts. As auditorias (SEO, JSON-LD, axe, carga, privacidade)
// passam por ela pela lista de _paginas-modelo.ts.

async function abrir(page: Page, caminho = '/lp/modelo') {
  const resposta = await page.goto(caminho)
  await page.waitForLoadState('networkidle')
  return resposta
}

async function topoDe(page: Page, seletor: string): Promise<number> {
  const caixa = await page.locator(seletor).first().boundingBox()
  if (!caixa) throw new Error(`sem caixa: ${seletor}`)
  return caixa.y
}

test('CA-21-01: os blocos da fixture aparecem na ordem, com um H1 só', async ({ page }) => {
  const resposta = await abrir(page)

  expect(resposta?.status()).toBe(200)
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('h1')).toHaveText(
    'Pneus aro 17 para o seu carro, com entrega em todo o Brasil',
  )
  const ordem = [
    '.ts-banner',
    '.ts-sobre-hero',
    '.ts-hero__filtro',
    'section#vitrine-3',
    '.ts-secao--beneficios',
    'h2:text-is("Como escolher o pneu aro 17 certo")',
    '#marcas',
    '#lojas',
    '#avaliacoes',
    '.ts-seo',
    'h2:text-is("Perguntas sobre pneus aro 17")',
    '.ts-contato',
  ]
  const topos: number[] = []
  for (const seletor of ordem) topos.push(await topoDe(page, seletor))
  expect(topos).toEqual([...topos].sort((a, b) => a - b))
})

test('CA-21-02: a vitrine mostra até 8 cards da categoria e o link "Ver todos"', async ({
  page,
}) => {
  await abrir(page)

  const vitrine = page.locator('section#vitrine-3')
  await expect(vitrine.locator('#t-vitrine-3')).toHaveText('Pneus aro 17 em destaque')
  const cards = vitrine.locator('.ts-card')
  await expect(cards.first()).toBeVisible()
  expect(await cards.count()).toBeGreaterThan(0)
  expect(await cards.count()).toBeLessThanOrEqual(8)
  for (const nome of await vitrine.locator('.ts-card__nome').allTextContents()) {
    expect(nome).toContain('R17')
  }
  await expect(vitrine.getByRole('link', { name: 'Ver todos os pneus aro 17' })).toHaveAttribute(
    'href',
    '/c/carros-aro-17',
  )
})

test('CA-21-03: perguntas no acordeão, contato com WhatsApp e lojas em cartões', async ({
  page,
}) => {
  await abrir(page)

  const perguntas = page.locator('section', {
    has: page.locator('h2:text-is("Perguntas sobre pneus aro 17")'),
  })
  const botoes = perguntas.locator('.ts-faq__botao')
  await expect(botoes).toHaveCount(3)
  await expect(botoes.nth(1)).toHaveAttribute('aria-expanded', 'false')
  await botoes.nth(1).click()
  await expect(botoes.nth(1)).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('.ts-contato h2')).toHaveText('Ficou com dúvida sobre a medida?')
  await expect(page.locator('.ts-contato a.ts-btn--whatsapp')).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\//,
  )
  await expect(page.locator('#lojas .ts-lojas > li').first()).toBeVisible()
})

test('CA-21-04: a página leva noindex e canônica /lp/modelo, e fica fora do sitemap', async ({
  page,
  request,
}) => {
  await abrir(page)

  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/lp\/modelo$/)
  const sitemap = await request.get('/sitemap.xml')
  expect(await sitemap.text()).not.toContain('/lp/')
})

test('CA-21-05: slug inexistente responde 404', async ({ page }) => {
  const resposta = await abrir(page, '/lp/isto-nao-existe')

  expect(resposta?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Página não encontrada')
})

test('CA-21-06: com a API fora, o estado de erro com "Tentar de novo" traz a página de volta', async ({
  page,
}) => {
  const resposta = await abrir(page, '/lp/modelo?_falha_pagina=500')

  expect(resposta?.status()).toBe(200)
  const tentar = page.getByRole('button', { name: 'Tentar de novo' })
  await expect(tentar).toBeVisible()
  await tentar.click()
  await expect(page.locator('h1')).toHaveText(
    'Pneus aro 17 para o seu carro, com entrega em todo o Brasil',
  )
  await expect(page.locator('section#vitrine-3 .ts-card').first()).toBeVisible()
})

test('os invariantes de página valem (títulos, imagens, rolagem horizontal, alvos de toque)', async ({
  page,
}) => {
  test.slow()
  await abrir(page)
  await carregarImagensPreguicosas(page)

  await conferirInvariantes(page)
})
