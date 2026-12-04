import { expect, test, type Page } from '@playwright/test'

// T-1226 · REQ-12-08, REQ-12-10, REQ-12-12, REQ-12-13, REQ-12-14, REQ-12-22, REQ-12-23: a página
// de loja no computador (1440 px), contra o mock. Celular e as outras lojas: T-1228;
// independência do e-commerce: T-1227. A loja é buscada no servidor: a falha é simulada por
// `?_falha_loja=500` (plugin 11.lojas.ts, só em desenvolvimento).

test.skip(
  ({ viewport }) => (viewport?.width ?? 0) < 1000,
  'só no computador (T-1228 cobre o celular)',
)

async function abrir(page: Page, caminho = '/lojas/curitiba') {
  const resposta = await page.goto(caminho)
  await page.waitForLoadState('networkidle')
  return resposta
}

async function caixa(page: Page, seletor: string) {
  const resultado = await page.locator(seletor).first().boundingBox()
  if (!resultado) throw new Error(`sem caixa: ${seletor}`)
  return resultado
}

function colunas(xs: number[]): number {
  return new Set(xs.map(Math.round)).size
}

async function xsDe(page: Page, seletor: string): Promise<number[]> {
  return Promise.all(
    (await page.locator(seletor).all()).map(async (item) => (await item.boundingBox())!.x),
  )
}

test('CA-12-04: com banners, o carrossel a até 160 px do topo, a introdução branca logo depois (até 420 px) e nenhum hero', async ({
  page,
}) => {
  const resposta = await abrir(page)

  expect(resposta?.status()).toBe(200)
  const banner = await caixa(page, '.ts-banner--faixa')
  expect(banner.y).toBeLessThanOrEqual(160)
  const introducao = page.locator('header.ts-loja-intro')
  const proximo = await page
    .locator('.ts-banner--faixa')
    .evaluate((el) => el.nextElementSibling?.className ?? '')
  expect(proximo).toContain('ts-loja-intro')
  expect(await introducao.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    'rgb(255, 255, 255)',
  )
  expect((await introducao.boundingBox())!.height).toBeLessThanOrEqual(420)
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(introducao.locator('h1')).toHaveText(
    /TireShop Autocenter\s+Loja de pneus em\s+Curitiba/,
  )
  await expect(page.locator('.ts-loja-hero')).toHaveCount(0)
})

test('CA-12-05: sem banners, só o hero preto (até 640 px), sem carrossel, sem introdução e sem "Ofertas da loja"', async ({
  page,
}) => {
  await abrir(page, '/lojas/curitiba-sem-banners')

  const hero = page.locator('header.ts-loja-hero')
  await expect(hero).toHaveCount(1)
  expect((await hero.boundingBox())!.height).toBeLessThanOrEqual(640)
  await expect(page.locator('.ts-banner')).toHaveCount(0)
  await expect(page.locator('.ts-loja-intro')).toHaveCount(0)
  await expect(page.locator('h2', { hasText: 'Ofertas da loja' })).toHaveCount(0)
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(hero.locator('h1')).toContainText('Curitiba')
})

test('os 4 cards de contato vêm depois da abertura, em 4 colunas, sem botão passando da borda', async ({
  page,
}) => {
  await abrir(page)

  const abertura = await caixa(page, 'header.ts-loja-intro')
  const cards = page.locator('.ts-loja-info__card')
  await expect(cards).toHaveCount(4)
  expect((await cards.first().boundingBox())!.y).toBeGreaterThanOrEqual(
    abertura.y + abertura.height,
  )
  expect(colunas(await xsDe(page, '.ts-loja-info__card'))).toBe(4)
  for (const card of await cards.all()) {
    const borda = (await card.boundingBox())!
    for (const botao of await card.locator('.ts-btn').all()) {
      const b = (await botao.boundingBox())!
      expect(b.x).toBeGreaterThanOrEqual(borda.x - 0.5)
      expect(b.x + b.width).toBeLessThanOrEqual(borda.x + borda.width + 0.5)
    }
  }
})

test('CA-12-06: "Agendar" em Novo Hamburgo (cabeçalho e abertura) e em nenhum lugar de Curitiba', async ({
  page,
}) => {
  await abrir(page, '/lojas/novo-hamburgo')
  const url = 'https://www.tireshop.com.br/Lojas/NovoHamburgo/Agendamento'
  await expect(
    page.locator('header.ts-lojahead').getByRole('link', { name: 'Agendar serviço' }),
  ).toHaveAttribute('href', url)
  await expect(page.getByRole('link', { name: 'Agendar serviços' })).toHaveAttribute('href', url)

  await abrir(page)
  await expect(page.getByRole('link', { name: /Agendar/ })).toHaveCount(0)
})

test('CA-12-07: o card "Telefone e WhatsApp" não repete o número', async ({ page }) => {
  await abrir(page, '/lojas/novo-hamburgo')
  const cardNH = page.locator('.ts-loja-info__card', { hasText: 'Telefone e WhatsApp' })
  await expect(cardNH.locator('.ts-loja-info__valor')).toHaveText('(51) 3593-8888')

  await abrir(page)
  const card = page.locator('.ts-loja-info__card', { hasText: 'Telefone e WhatsApp' })
  await expect(card.locator('a')).toHaveText([
    '(41) 3333-1777',
    'WhatsApp (41) 98481-6579',
    'WhatsApp (41) 99155-8619',
  ])
})

test('CA-12-08: a vitrine tem 4 cards em 4 colunas, com o preço da loja e "Pedir no WhatsApp", sem Comprar nem selo de frete', async ({
  page,
}) => {
  await abrir(page)

  const vitrine = page.locator('#vitrine')
  await vitrine.scrollIntoViewIfNeeded()
  const cards = vitrine.locator('article.ts-card')
  await expect(cards).toHaveCount(4)
  expect(colunas(await xsDe(page, '#vitrine article.ts-card'))).toBe(4)
  const primeiro = cards.first()
  await expect(primeiro.locator('.ts-preco__valor')).toHaveText('R$ 529,00')
  await expect(primeiro.locator('.ts-preco__prazo .ts-preco__rotulo')).toHaveText(
    /em até\s+10x de R\$\s52,90\s+sem juros/,
  )
  await expect(primeiro.locator('.ts-preco__vista')).toContainText('R$ 497,26 à vista')
  await expect(primeiro.getByRole('link', { name: /^Pedir no WhatsApp: / })).toHaveAttribute(
    'href',
    'https://wa.me/5541984816579',
  )
  await expect(vitrine.getByRole('button', { name: /Comprar/ })).toHaveCount(0)
  await expect(vitrine.locator('.ts-selo-frete')).toHaveCount(0)
})

test('CA-12-09: marcas em guias — Pneus aberta com 5 logos; seta para a direita, End e Home', async ({
  page,
}) => {
  await abrir(page)

  const guias = page.locator('[role="tablist"][aria-label="Tipos de marca"] [role="tab"]')
  await expect(guias.first()).toHaveAttribute('aria-selected', 'true')
  await expect(guias.first()).toContainText('Pneus')
  const visivel = page.locator('#marcas-loja [role="tabpanel"]:not([hidden])')
  await expect(visivel).toHaveCount(1)
  await expect(visivel.locator('img')).toHaveCount(5)

  await guias.first().focus()
  await page.keyboard.press('ArrowRight')
  await expect(guias.nth(1)).toBeFocused()
  await expect(guias.nth(1)).toContainText('Freios')
  await expect(visivel.locator('img')).toHaveCount(14)
  await page.keyboard.press('End')
  await expect(guias.last()).toHaveAttribute('aria-selected', 'true')
  await expect(guias.last()).toContainText('Outras marcas')
  await page.keyboard.press('Home')
  await expect(guias.first()).toHaveAttribute('aria-selected', 'true')
})

test('CA-12-11: Curitiba fecha com o texto da liveSEO; Novo Hamburgo, com o FAQ e o WhatsApp da loja; os dois têm AutomotiveBusiness e FAQPage', async ({
  page,
  request,
}) => {
  await abrir(page)
  await expect(
    page.locator('h2', { hasText: 'TireShop Auto Center: a sua loja de pneus em Curitiba' }),
  ).toHaveCount(1)
  await expect(
    page.locator('#sobre-a-loja').getByRole('button', { name: 'Ler mais' }),
  ).toBeVisible()
  await expect(page.locator('.ts-faq')).toHaveCount(0)

  await abrir(page, '/lojas/novo-hamburgo')
  const faq = page.locator('#faq')
  await expect(faq.locator('h2')).toHaveText('Perguntas sobre a loja')
  await expect(faq.locator('.ts-faq__item')).toHaveCount(4)
  await expect(faq.locator('a.ts-btn--whatsapp')).toHaveAttribute(
    'href',
    'https://wa.me/555135938888',
  )

  for (const slug of ['curitiba', 'novo-hamburgo']) {
    const html = await (await request.get(`/lojas/${slug}`)).text()
    expect(html, slug).toContain('"@type":"AutomotiveBusiness"')
    expect(html, slug).toContain('"@type":"FAQPage"')
  }
})

test('CA-12-12: o mapa aparece direto: um iframe lazy com o título da loja, sem botão', async ({
  page,
}) => {
  await abrir(page)
  const iframe = page.locator('#mapa iframe')
  await expect(page.locator('iframe')).toHaveCount(1)
  await expect(iframe).toHaveAttribute('title', 'Mapa da TireShop Curitiba no Google Maps')
  await expect(iframe).toHaveAttribute('loading', 'lazy')
  await expect(iframe).toHaveAttribute('src', /google\.com\/maps/)
  await expect(page.getByRole('button', { name: 'Ver o mapa' })).toHaveCount(0)
})

test('a ordem dos blocos: abertura, cards, vitrine, serviços, marcas, mapa, condições, fechamento', async ({
  page,
}) => {
  await abrir(page)

  const ordem = [
    'header.ts-loja-intro',
    '.ts-secao--info',
    '#vitrine',
    '#servicos',
    '#marcas-loja',
    '#mapa',
    'section[aria-label="Condições da loja"]',
    '#sobre-a-loja',
  ]
  const posicoes = await page.evaluate((seletores) => {
    const todos = [...document.querySelectorAll('main *')]
    return seletores.map((seletor) => todos.indexOf(document.querySelector(seletor)!))
  }, ordem)
  expect(posicoes.every((posicao) => posicao >= 0)).toBe(true)
  expect([...posicoes].sort((a, b) => a - b)).toEqual(posicoes)
})

test('o HTML do servidor tem um H1, a canônica, AutomotiveBusiness e FAQPage; revalida a cada 10 minutos', async ({
  request,
}) => {
  const resposta = await request.get('/lojas/curitiba')
  const html = await resposta.text()

  expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
  expect(html).toMatch(
    /<link[^>]+rel="canonical"[^>]+href="http:\/\/localhost:3000\/lojas\/curitiba"/,
  )
  expect(html).toContain('"@type":"AutomotiveBusiness"')
  expect(html).toContain('"@type":"FAQPage"')
  expect(resposta.headers()['cache-control']).toBe('public, s-maxage=600, stale-while-revalidate')
})

test('CA-12-14: /lojas/florianopolis responde 404 com a página de não encontrado', async ({
  page,
}) => {
  const resposta = await page.goto('/lojas/florianopolis')

  expect(resposta?.status()).toBe(404)
  await expect(page.locator('h1')).toHaveText('Página não encontrada')
})

test('com GET /lojas/{slug} falhando, a página mostra o estado de erro com "Tentar de novo", sem o cabeçalho do e-commerce', async ({
  page,
}) => {
  const resposta = await abrir(page, '/lojas/curitiba?_falha_loja=500')

  expect(resposta?.status()).toBe(200)
  await expect(page.locator('.ts-header')).toHaveCount(0)
  await expect(page.locator('h1')).toHaveCount(1)
  const erro = page.locator('.ts-loja-erro')
  await expect(erro.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()

  await erro.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(page.locator('header.ts-lojahead')).toBeVisible()
  await expect(page.locator('header.ts-loja-intro h1')).toContainText('Curitiba')
})
