import { expect, test, type Page } from '@playwright/test'

// T-1108 · REQ-11-01, REQ-11-02, REQ-11-03, REQ-11-06, REQ-11-07, REQ-11-09, REQ-11-11, REQ-11-12:
// o Sobre nós no computador (1440 px), contra o mock. Celular e sem JavaScript são da T-1109. O
// conteúdo é buscado no servidor: a falha é simulada por `?_falha_institucional=500`, o parâmetro
// de desenvolvimento do plugin 12.conteudo.ts (o `page.route` não alcança o servidor).

test.skip(
  ({ viewport }) => (viewport?.width ?? 0) < 1000,
  'só no computador (T-1109 cobre o celular)',
)

async function abrir(page: Page, caminho = '/sobre-nos') {
  const resposta = await page.goto(caminho)
  await page.waitForLoadState('networkidle')
  return resposta
}

async function caixa(page: Page, seletor: string) {
  const resultado = await page.locator(seletor).first().boundingBox()
  if (!resultado) throw new Error(`sem caixa: ${seletor}`)
  return resultado
}

// T-1435 · REQ-14-05: banner, fatos e só então a apresentação, em fundo claro.
test('CA-11-01: banner, os quatro fatos e a apresentação clara com o H1, texto à esquerda e vídeo à direita', async ({
  page,
}) => {
  const resposta = await abrir(page)

  expect(resposta?.status()).toBe(200)
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('h1')).toHaveText('Olá, somos a TireShop!')
  const banner = await caixa(page, '.ts-sobre-banner img')
  const fatos = await caixa(page, '.ts-sobre-fatos')
  const apresentacao = await caixa(page, '.ts-sobre-hero')
  expect(banner.y).toBeLessThan(fatos.y)
  expect(fatos.y).toBeLessThan(apresentacao.y)
  const arte = page.locator('.ts-sobre-banner img')
  await expect(arte).not.toHaveAttribute('loading', 'lazy')
  await expect
    .poll(() => arte.evaluate((el: HTMLImageElement) => el.currentSrc))
    .toMatch(/banner-sobre-nos-[lm]@[12]x\.webp$/)
  await expect
    .poll(() => arte.evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0)
  const hero = page.locator('.ts-sobre-hero')
  const fundo = await hero.evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(Number(fundo.match(/\d+/)![0])).toBeGreaterThan(230)
  await expect(hero.locator('.ts-video__capa img')).toHaveAttribute('loading', 'lazy')
  await expect(hero.locator('figcaption')).toContainText(
    'TireShop - A evolução nos conecta com você!',
  )
  const texto = await caixa(page, '.ts-sobre-hero__texto')
  const video = await caixa(page, '.ts-sobre-hero__video')
  expect(texto.x).toBeLessThan(video.x)
  expect(Math.abs(texto.y - video.y)).toBeLessThan(140)
  await expect(page.locator('.ts-sobre-fatos strong')).toHaveText([
    'Desde 2001',
    '5 lojas físicas',
    'Estoque 100% próprio',
    'Até 12x sem juros',
  ])
})

test('CA-11-02: duas linhas duplas, cada uma com duas colunas lado a lado', async ({ page }) => {
  await abrir(page)

  const linhas = page
    .locator('section .ts-sobre-dupla')
    .filter({ hasNot: page.locator('#estoque') })
  const missao = await caixa(page, 'h2:text-is("Missão da TireShop")')
  const visao = await caixa(page, 'h2:text-is("Nossa visão")')
  expect(missao.x).toBeLessThan(visao.x)
  expect(Math.abs(missao.y - visao.y)).toBeLessThan(5)

  const videoDaLinha = await caixa(page, '.ts-sobre-dupla__video')
  const lojas = await caixa(page, 'h2:text-is("Conheça nossas lojas físicas")')
  expect(videoDaLinha.x).toBeLessThan(lojas.x)
  expect(videoDaLinha.y).toBeLessThan(lojas.y + lojas.height + 200)
  await expect(page.locator('.ts-sobre-dupla__video figcaption')).toContainText(
    'Comprar na TireShop é confiável? Uma dica do Tarso Marques!',
  )
  await expect(page.locator('.ts-sobre-cidades li')).toHaveCount(5)
  expect(await linhas.count()).toBeGreaterThanOrEqual(2)
  await expect(page.locator('h2', { hasText: 'Conheça nossas lojas físicas' })).toHaveCount(1)
})

test('CA-11-03: nenhum iframe ao abrir; ao tocar a primeira capa, o player com título e foco', async ({
  page,
}) => {
  await abrir(page)
  await expect(page.locator('iframe')).toHaveCount(0)

  await page.locator('.ts-sobre-hero a.ts-video__capa').click()

  const iframe = page.locator('.ts-sobre-hero iframe')
  await expect(iframe).toHaveAttribute(
    'src',
    /^https:\/\/www\.youtube-nocookie\.com\/embed\/NUM0AGJL3dU/,
  )
  await expect(iframe).toHaveAttribute('title', 'TireShop - A evolução nos conecta com você!')
  await expect(iframe).toBeFocused()
})

test('CA-11-06: Estoque em duas colunas e 3 fotos carregadas', async ({ page }) => {
  await abrir(page)

  const estoque = page.locator('#estoque')
  await estoque.scrollIntoViewIfNeeded()
  await expect(estoque.locator('h2')).toHaveText('Estoque')
  await expect(estoque.locator('h3')).toHaveText('Produto indisponível ou Sob Consulta')
  const h2 = (await estoque.locator('h2').boundingBox())!
  const h3 = (await estoque.locator('h3').boundingBox())!
  expect(h2.x).toBeLessThan(h3.x)
  await expect(estoque.locator('.ts-sobre-texto').first().locator('p')).toHaveCount(2)
  const fotos = estoque.locator('.ts-sobre-fotos img')
  await expect(fotos).toHaveCount(3)
  for (const [indice, foto] of (await fotos.all()).entries()) {
    await foto.scrollIntoViewIfNeeded()
    await expect(foto).toHaveAttribute('alt', `Estoque da TireShop, foto ${indice + 1}`)
    await expect
      .poll(() => foto.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0)
  }
})

// T-1215: desde que as lojas vêm de `GET /lojas`, "sem lojas" é a falha simulada no servidor
// (`?_falha_lojas=500`, plugin 11.lojas.ts).
test('CA-11-09: sem lojas, a seção mostra o texto de apoio e "Ver todas as lojas" para /lojas', async ({
  page,
}) => {
  const resposta = await abrir(page, '/sobre-nos?_falha_lojas=500')

  expect(resposta?.status()).toBe(200)
  const secao = page.getByRole('region', { name: 'Lojas físicas' })
  await expect(secao.locator('.ts-sobre-loja')).toHaveCount(0)
  await expect(secao.locator('.ts-sobre-lojas__texto p')).toContainText(
    'Contamos ainda com cinco lojas físicas',
  )
  await expect(secao.getByRole('link', { name: 'Ver todas as lojas' })).toHaveAttribute(
    'href',
    '/lojas',
  )
})

test('com falha em /institucional, o conteúdo dá lugar ao estado de erro com "Tentar de novo"', async ({
  page,
}) => {
  const resposta = await abrir(page, '/sobre-nos?_falha_institucional=500')

  expect(resposta?.status()).toBe(200)
  await expect(page.locator('.ts-sobre-hero')).toHaveCount(0)
  const erro = page.locator('.ts-sobre-erro')
  await expect(erro.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()

  await erro.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(page.locator('h1')).toHaveText('Olá, somos a TireShop!')
})

test('migalhas Home › Sobre nós, o filtro compacto no topo e a faixa de avaliações antes do rodapé', async ({
  page,
}) => {
  await abrir(page)

  expect(await page.locator('.ts-migalhas li').allInnerTexts()).toEqual(['Home', 'Sobre nós'])
  const filtro = await caixa(page, 'form.ts-filtro-compacto')
  const migalhas = await caixa(page, '.ts-migalhas')
  expect(filtro.y).toBeLessThan(migalhas.y)
  await expect(page.locator('#avaliacoes')).toBeVisible()
  const ordem = await page.evaluate(() => {
    const faixa = document.querySelector('#avaliacoes')!
    const estoque = document.querySelector('#estoque')!
    const rodape = document.querySelector('footer')!
    return (
      Boolean(estoque.compareDocumentPosition(faixa) & Node.DOCUMENT_POSITION_FOLLOWING) &&
      Boolean(faixa.compareDocumentPosition(rodape) & Node.DOCUMENT_POSITION_FOLLOWING)
    )
  })
  expect(ordem).toBe(true)
})

test('o HTML do servidor tem um H1, a canônica e o BreadcrumbList', async ({ request }) => {
  const html = await (await request.get('/sobre-nos')).text()

  expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
  expect(html).toMatch(/<link[^>]+rel="canonical"[^>]+href="http:\/\/localhost:3000\/sobre-nos"/)
  expect(html).toContain('"@type":"BreadcrumbList"')
  expect(html).toContain('<title>Sobre nós | TireShop</title>')
})
