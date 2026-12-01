import { expect, test, type Page } from '@playwright/test'
import { carregarImagensPreguicosas, conferirInvariantes } from './_invariantes'

// T-1214 · REQ-12-01..REQ-12-07: o hub `/lojas` no computador (1440 px) e no celular (390 px),
// contra o mock. Herda as regras `_lojas` do tools/hifi/verify.py. As lojas são buscadas no
// servidor: a falha é simulada por `?_falha_lojas=500`, o parâmetro de desenvolvimento do plugin
// 11.lojas.ts (o `page.route` não alcança o servidor).

function noCelular(page: Page): boolean {
  return (page.viewportSize()?.width ?? 0) < 900
}

async function abrir(page: Page, caminho = '/lojas') {
  const resposta = await page.goto(caminho)
  await page.waitForLoadState('networkidle')
  return resposta
}

const cartoes = (page: Page) => page.locator('ol.ts-hub__lojas > li > article.ts-loja-hub')

test('CA-12-01: H1 sem destaque, 5 cartões começando por Novo Hamburgo, cada um completo, e nenhum filtro', async ({
  page,
}) => {
  const resposta = await abrir(page)

  expect(resposta?.status()).toBe(200)
  const h1 = page.locator('h1')
  await expect(h1).toHaveCount(1)
  await expect(h1).toHaveText('Lojas físicas TireShop: pneus e serviços automotivos')
  expect(await h1.locator('*').count()).toBe(0)
  const traco = await h1.evaluate((el) => {
    const estilo = getComputedStyle(el)
    return { sublinhado: estilo.textDecorationLine, sombra: estilo.boxShadow }
  })
  expect(traco).toEqual({ sublinhado: 'none', sombra: 'none' })
  expect(await page.locator('.ts-migalhas li').allInnerTexts()).toEqual(['Home', 'Lojas físicas'])

  await expect(cartoes(page)).toHaveCount(5)
  await expect(cartoes(page).first().locator('h2')).toContainText('Novo Hamburgo')
  for (const cartao of await cartoes(page).all()) {
    await expect(cartao.locator('img')).toHaveCount(1)
    await expect(cartao.locator('address')).toBeVisible()
    await expect(cartao.locator('.ts-loja-hub__horario')).not.toBeEmpty()
    await expect(cartao.locator('.ts-loja-hub__servicos li')).toHaveCount(6)
    await expect(cartao.locator('a.ts-btn--whatsapp')).toHaveAttribute(
      'href',
      /^https:\/\/wa\.me\//,
    )
    await expect(cartao.getByRole('link', { name: 'Ver a loja' })).toBeVisible()
    await expect(cartao.getByRole('link', { name: 'Como chegar' })).toBeVisible()
  }
  await expect(page.locator('form.ts-filtro, form.ts-filtro-compacto')).toHaveCount(0)
  await expect(page.locator('#m-largura')).toHaveCount(0)
})

test('"Três jeitos de comprar": 3 passos; a oficina não é retirada e tem o regulamento; agendamento em Novo Hamburgo e Ribeirão Preto', async ({
  page,
}) => {
  await abrir(page)

  const secao = page.locator('section', {
    has: page.locator('h2', { hasText: 'Três jeitos de comprar' }),
  })
  const passos = secao.locator('ol.ts-tres > li')
  await expect(passos).toHaveCount(3)
  await expect(passos.locator('h3')).toHaveCount(3)
  await expect(passos.nth(1)).toContainText('A oficina não é ponto de retirada.')
  await expect(passos.nth(1).getByRole('link', { name: 'Regulamento' })).toHaveAttribute(
    'href',
    /EntregaLojaFisica/,
  )
  await expect(passos.nth(2)).toContainText('Novo Hamburgo e Ribeirão Preto')
})

test('"Onde estamos": 5 endereços com "Abrir no Google Maps"; o mapa só carrega ao tocar na capa', async ({
  page,
}) => {
  await abrir(page)

  const secao = page.locator('section', { has: page.locator('h2', { hasText: 'Onde estamos' }) })
  const enderecos = secao.locator('.ts-hub__enderecos li')
  await expect(enderecos).toHaveCount(5)
  for (const endereco of await enderecos.all()) {
    await expect(endereco.getByRole('link', { name: 'Abrir no Google Maps' })).toBeVisible()
  }
  await expect(page.locator('iframe')).toHaveCount(0)

  await secao.getByRole('button', { name: 'Ver o mapa' }).click()

  const iframe = page.locator('iframe')
  await expect(iframe).toHaveCount(1)
  await expect(iframe).toHaveAttribute('title', 'Mapa das lojas TireShop no Google Maps')
})

test('CA-12-02: fecha com o texto da liveSEO em H2 e "Ler mais", sem acordeão, e FAQPage com 8 perguntas', async ({
  page,
  request,
}) => {
  await abrir(page)

  const texto = page.locator('#sobre-as-lojas')
  await expect(
    texto.locator('h2', {
      hasText: 'Lojas físicas TireShop: pneus e soluções automotivas presenciais',
    }),
  ).toHaveCount(1)
  await expect(texto.getByRole('button', { name: 'Ler mais' })).toBeVisible()
  await expect(page.locator('.ts-faq')).toHaveCount(0)

  const html = await (await request.get('/lojas')).text()
  expect(html).not.toContain('<comment')
  const blocos = [
    ...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g),
  ].map((m) => JSON.parse(m[1]!) as { '@type': string; mainEntity?: unknown[] })
  const faq = blocos.find((bloco) => bloco['@type'] === 'FAQPage')
  expect(faq?.mainEntity).toHaveLength(8)
  expect(blocos.map((bloco) => bloco['@type'])).toContain('BreadcrumbList')
  expect(html).toMatch(/<link[^>]+rel="canonical"[^>]+href="http:\/\/localhost:3000\/lojas"/)
})

test('CA-12-03: "Ver a loja" de Curitiba leva a /lojas/curitiba, com o cabeçalho da loja', async ({
  page,
}) => {
  await abrir(page)

  await page.locator('#loja-curitiba').getByRole('link', { name: 'Ver a loja' }).click()

  await expect(page).toHaveURL(/\/lojas\/curitiba$/)
  await expect(page.locator('header.ts-lojahead')).toBeVisible()
  await expect(page.locator('.ts-header')).toHaveCount(0)
})

test('com GET /lojas falhando, os cartões dão lugar ao estado de erro com "Tentar de novo", e o status é 200', async ({
  page,
}) => {
  const resposta = await abrir(page, '/lojas?_falha_lojas=500')

  expect(resposta?.status()).toBe(200)
  await expect(cartoes(page)).toHaveCount(0)
  await expect(page.locator('h1')).toHaveCount(1)
  const erro = page.locator('.ts-hub__erro')
  await expect(erro.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()

  await erro.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(cartoes(page)).toHaveCount(5)
})

test('no celular, cada cartão empilha foto e texto e os botões ocupam a largura; a faixa de avaliações vem antes do rodapé', async ({
  page,
}) => {
  await abrir(page)

  if (noCelular(page)) {
    for (const cartao of await cartoes(page).all()) {
      const foto = (await cartao.locator('.ts-loja-hub__foto').boundingBox())!
      const corpo = (await cartao.locator('.ts-loja-hub__corpo').boundingBox())!
      expect(corpo.y).toBeGreaterThanOrEqual(foto.y + foto.height - 1)
      const larguraDoCorpo = corpo.width
      for (const botao of await cartao.locator('.ts-loja-hub__acoes .ts-btn').all()) {
        const caixa = (await botao.boundingBox())!
        expect(caixa.width).toBeGreaterThan(larguraDoCorpo * 0.9)
      }
    }
  }
  await expect(page.locator('#avaliacoes')).toBeVisible()
  const ordem = await page.evaluate(() => {
    const faixa = document.querySelector('#avaliacoes')!
    const texto = document.querySelector('#sobre-as-lojas')!
    const rodape = document.querySelector('footer')!
    return (
      Boolean(texto.compareDocumentPosition(faixa) & Node.DOCUMENT_POSITION_FOLLOWING) &&
      Boolean(faixa.compareDocumentPosition(rodape) & Node.DOCUMENT_POSITION_FOLLOWING)
    )
  })
  expect(ordem).toBe(true)
})

test('o hub revalida a cada hora (cache-control)', async ({ request }) => {
  const resposta = await request.get('/lojas')

  expect(resposta.headers()['cache-control']).toBe('public, s-maxage=3600, stale-while-revalidate')
})

test('conferirInvariantes(page) passa no hub', async ({ page }) => {
  test.slow()
  await abrir(page)
  await carregarImagensPreguicosas(page)

  await conferirInvariantes(page)
})
