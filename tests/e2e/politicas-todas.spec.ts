import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { conferirInvariantes } from './_invariantes'
import { urlDaApi } from './_api'

// T-1013 · REQ-10-01, REQ-10-02, REQ-10-03, REQ-10-06, REQ-10-12: as 8 políticas no computador
// (1440 px) e no celular (390 px). A lista de slugs vem de `GET /politicas` (o mock), nunca de uma
// lista fixa no teste. Herda as regras `_politica` do tools/hifi/verify.py.

type Resumo = { slug: string; rotuloMenu: string }

async function osResumos(request: APIRequestContext): Promise<Resumo[]> {
  const resposta = await request.get(urlDaApi('/politicas'))
  expect(resposta.ok()).toBe(true)
  const { itens } = (await resposta.json()) as { itens: Resumo[] }
  expect(itens.length).toBeGreaterThan(0)
  return itens
}

function noCelular(page: Page): boolean {
  return (page.viewportSize()?.width ?? 0) < 900
}

/** A lista que a pessoa vê: a fixa no computador; a do acordeão no celular. */
function listaVisivel(page: Page) {
  return noCelular(page)
    ? page.locator('.ts-politicas-nav__movel .ts-politicas-nav__lista')
    : page.locator('.ts-politicas-nav__fixo .ts-politicas-nav__lista')
}

async function abrir(page: Page, caminho: string) {
  const resposta = await page.goto(caminho)
  await page.waitForLoadState('networkidle')
  return resposta
}

test('cada política abre com status 200, um H1 e exatamente um item ativo na lista visível', async ({
  page,
  request,
}) => {
  test.slow()
  for (const { slug, rotuloMenu } of await osResumos(request)) {
    const resposta = await abrir(page, `/ajuda/${slug}`)

    expect(resposta?.status(), slug).toBe(200)
    await expect(page.locator('h1'), slug).toHaveCount(1)
    const ativos = listaVisivel(page).locator('a[aria-current="page"]')
    await expect(ativos, slug).toHaveCount(1)
    await expect(ativos, slug).toHaveText(rotuloMenu)
    await expect(page.locator('form.ts-filtro-compacto'), slug).toHaveCount(1)
    await expect(page.locator('.ts-migalhas'), slug).toContainText('Ajuda')
  }
})

test('CA-10-04: no celular, o menu fixo some e o acordeão "Todas as políticas" abre fechado; aberto, mostra os 8 links com Garantia marcada', async ({
  page,
  request,
}) => {
  test.skip(!noCelular(page), 'só no celular (390 px)')
  const resumos = await osResumos(request)
  await abrir(page, '/ajuda/garantia')

  expect(
    await page.locator('.ts-politicas-nav__fixo').evaluate((el) => getComputedStyle(el).display),
  ).toBe('none')
  const acordeao = page.locator('details.ts-politicas-nav__movel')
  await expect(acordeao).toBeVisible()
  await expect(acordeao).not.toHaveAttribute('open')
  await expect(acordeao.locator('summary')).toHaveText('Todas as políticas')
  const altura = (await acordeao.locator('summary').boundingBox())!.height
  expect(Math.round(altura)).toBe(52)

  await acordeao.locator('summary').click()

  const links = acordeao.locator('a')
  await expect(links).toHaveCount(resumos.length)
  for (const link of await links.all()) await expect(link).toBeVisible()
  await expect(acordeao.locator('a[aria-current="page"]')).toHaveText('Política de Garantia')
})

test('no computador, o menu fixo é sticky, tem 280 px e o acordeão do celular não aparece', async ({
  page,
}) => {
  test.skip(noCelular(page), 'só no computador (1440 px)')
  await abrir(page, '/ajuda/garantia')

  const fixo = page.locator('.ts-politicas-nav__fixo')
  expect(await fixo.evaluate((el) => getComputedStyle(el).position)).toBe('sticky')
  expect(Math.abs((await fixo.boundingBox())!.width - 280)).toBeLessThanOrEqual(1)
  await expect(page.locator('details.ts-politicas-nav__movel')).toBeHidden()
})

test('CA-10-05: Perguntas Frequentes tem 17 perguntas em H2 com botão, a primeira aberta, e FAQPage com 17 itens', async ({
  page,
}) => {
  await abrir(page, '/ajuda/perguntas-frequentes')

  const botoes = page.locator('.ts-politica__texto h2.ts-faq__pergunta > button')
  await expect(botoes).toHaveCount(17)
  await expect(botoes.first()).toHaveText('TireShop tem loja física?')
  await expect(botoes.first()).toHaveAttribute('aria-expanded', 'true')
  await expect(botoes.nth(1)).toHaveAttribute('aria-expanded', 'false')

  const blocos = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((scripts) => scripts.map((script) => JSON.parse(script.textContent ?? '{}')))
  const faq = blocos.find((bloco) => bloco['@type'] === 'FAQPage') as
    { mainEntity: unknown[] } | undefined
  expect(faq?.mainEntity).toHaveLength(17)
})

test('CA-10-10: sem JavaScript, o HTML do servidor já traz o H1, as 17 perguntas e as 17 respostas', async ({
  request,
}) => {
  const html = await (await request.get('/ajuda/perguntas-frequentes')).text()

  expect(html).toMatch(/<h1[^>]*>Perguntas Frequentes<\/h1>/)
  expect(html.match(/class="ts-faq__pergunta"/g)).toHaveLength(17)
  expect(html.match(/class="ts-faq__resposta"/g)).toHaveLength(17)
  expect(html).toContain('TireShop tem loja física?')
  expect(html).toContain('Comprei o pneu errado, como devo proceder?')
  expect(html).toContain('Sim, a TireShop possui lojas físicas.')
})

test('uma pergunta abre e fecha só com o teclado (Tab, Enter)', async ({ page }) => {
  await abrir(page, '/ajuda/perguntas-frequentes')
  const botoes = page.locator('.ts-politica__texto .ts-faq__botao')

  // A primeira resposta abre aberta e tem um link: fechada pelo Enter, o Tab seguinte vai direto
  // ao botão da segunda pergunta.
  await botoes.first().focus()
  await page.keyboard.press('Enter')
  await expect(botoes.first()).toHaveAttribute('aria-expanded', 'false')
  await page.keyboard.press('Tab')
  await expect(botoes.nth(1)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(botoes.nth(1)).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('.ts-politica__texto .ts-faq__resposta').nth(1)).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(botoes.nth(1)).toHaveAttribute('aria-expanded', 'false')
})

test('em Trocas e Devoluções, o passo 1 fala das imagens (regra herdada do protótipo)', async ({
  page,
}) => {
  await abrir(page, '/ajuda/trocas-e-devolucoes')

  await expect(page.locator('h1')).toHaveText(
    'Política de trocas e devoluções TireShop: Saiba como funciona',
  )
  await expect(page.locator('ol.ts-passos > li').first()).toContainText('imagens')
})

test('conferirInvariantes(page) passa nas 8 políticas', async ({ page, request }) => {
  test.slow()
  test.setTimeout(240_000)
  for (const { slug } of await osResumos(request)) {
    await abrir(page, `/ajuda/${slug}`)
    await expect(conferirInvariantes(page), slug).resolves.toBeUndefined()
  }
})
