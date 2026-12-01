import { expect, test, type Page } from '@playwright/test'
import { carregarImagensPreguicosas, conferirInvariantes } from './_invariantes'

// T-1215 · REQ-12-26, REQ-12-27: o Sobre nós e o mega menu "Lojas Físicas" com os dados de
// `GET /lojas`, no computador (1440 px) e no celular (390 px). A busca é no servidor: a falha é
// simulada por `?_falha_lojas=500` e o número de pedidos vem no cabeçalho `x-dev-chamadas-lojas`
// (plugin 11.lojas.ts, só em desenvolvimento).

function noCelular(page: Page): boolean {
  return (page.viewportSize()?.width ?? 0) < 900
}

async function abrir(page: Page, caminho: string) {
  const pedidosDoNavegador: string[] = []
  page.on('request', (pedido) => {
    const url = new URL(pedido.url())
    if (url.pathname === '/api/mock/lojas') pedidosDoNavegador.push(url.pathname)
  })
  const resposta = await page.goto(caminho)
  await page.waitForLoadState('networkidle')
  return { resposta, pedidosDoNavegador }
}

const secaoDoSobre = (page: Page) => page.getByRole('region', { name: 'Lojas físicas' })

test('CA-15: no Sobre nós, 5 cartões (3 colunas no computador, 1 no celular), cada um levando à própria loja', async ({
  page,
}) => {
  await abrir(page, '/sobre-nos')

  const cartoes = secaoDoSobre(page).locator('.ts-sobre-loja')
  await expect(cartoes).toHaveCount(5)
  const xs = new Set(
    await Promise.all(
      (await cartoes.all()).map(async (cartao) => Math.round((await cartao.boundingBox())!.x)),
    ),
  )
  expect(xs.size).toBe(noCelular(page) ? 1 : 3)

  const destinos = await secaoDoSobre(page)
    .getByRole('link', { name: 'Conheça a loja' })
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')))
  expect(destinos).toEqual([
    '/lojas/novo-hamburgo',
    '/lojas/joinville',
    '/lojas/curitiba',
    '/lojas/sao-paulo',
    '/lojas/ribeirao-preto',
  ])
})

test('o cartão de Novo Hamburgo mostra o telefone, 6 serviços e "Ver todos os 11 serviços"; nenhuma foto quebrada', async ({
  page,
}) => {
  await abrir(page, '/sobre-nos')

  const novoHamburgo = secaoDoSobre(page).locator('.ts-sobre-loja').first()
  await expect(novoHamburgo.locator('.ts-sobre-loja__fone')).toHaveText('(51) 3593-8888')
  await expect(novoHamburgo.locator('.ts-sobre-loja__corpo > ul.ts-sobre-servicos li')).toHaveCount(
    6,
  )
  await expect(novoHamburgo.locator('summary')).toHaveText('Ver todos os 11 serviços')
  for (const foto of await secaoDoSobre(page).locator('.ts-sobre-loja > img').all()) {
    await foto.scrollIntoViewIfNeeded()
    await expect
      .poll(() => foto.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0)
  }
})

test('CA-12-16: na Home, o mega menu "Lojas Físicas" mostra as 5 lojas, cada uma levando à própria página, e "Ver todas as lojas"', async ({
  page,
}) => {
  test.skip(noCelular(page), 'o mega menu é do computador; no celular, "Lojas Físicas" é um link')
  await abrir(page, '/')

  await page.locator('.ts-mega summary', { hasText: 'Lojas Físicas' }).click()

  const lojas = page.locator('.ts-mega__lojas .ts-mega__loja')
  await expect(lojas).toHaveCount(5)
  const primeira = lojas.first()
  await expect(primeira).toHaveAttribute('href', '/lojas/novo-hamburgo')
  await expect(primeira.locator('img')).toHaveAttribute('alt', 'Fachada da TireShop Novo Hamburgo')
  await expect(primeira.locator('strong')).toHaveText('Novo Hamburgo RS')
  await expect(primeira.locator('small')).toHaveText('Rua Coronel Frederico Linck, 88')
  const destinos = await lojas.evaluateAll((links) =>
    links.map((link) => link.getAttribute('href')),
  )
  expect(destinos).toEqual([
    '/lojas/novo-hamburgo',
    '/lojas/joinville',
    '/lojas/curitiba',
    '/lojas/sao-paulo',
    '/lojas/ribeirao-preto',
  ])
  await expect(
    page.locator('.ts-mega--lojas').getByRole('link', { name: 'Ver todas as lojas' }),
  ).toHaveAttribute('href', '/lojas')
})

test('com GET /lojas falhando, "Lojas Físicas" é um link simples e o Sobre nós mostra só o texto de apoio; as páginas respondem 200', async ({
  page,
}) => {
  const { resposta: home } = await abrir(page, '/?_falha_lojas=500')
  expect(home?.status()).toBe(200)
  await expect(page.locator('.ts-mega--lojas')).toHaveCount(0)
  if (!noCelular(page)) {
    await expect(
      page.locator('header').getByRole('link', { name: 'Lojas Físicas', exact: true }),
    ).toHaveAttribute('href', '/lojas')
  }

  const { resposta: sobre } = await abrir(page, '/sobre-nos?_falha_lojas=500')
  expect(sobre?.status()).toBe(200)
  await expect(secaoDoSobre(page).locator('.ts-sobre-loja')).toHaveCount(0)
  await expect(secaoDoSobre(page).locator('.ts-sobre-lojas__texto p')).toBeVisible()
  await expect(
    secaoDoSobre(page).getByRole('link', { name: 'Ver todas as lojas' }),
  ).toHaveAttribute('href', '/lojas')
})

test('as lojas são pedidas uma vez por página, com o mega menu e a seção do Sobre nós na mesma tela', async ({
  page,
}) => {
  const { resposta, pedidosDoNavegador } = await abrir(page, '/sobre-nos')

  expect(resposta?.headers()['x-dev-chamadas-lojas']).toBe('1')
  expect(pedidosDoNavegador).toEqual([])
  await expect(secaoDoSobre(page).locator('.ts-sobre-loja')).toHaveCount(5)
})

test('a página de loja não pede GET /lojas', async ({ page }) => {
  const { resposta, pedidosDoNavegador } = await abrir(page, '/lojas/curitiba')

  expect(resposta?.status()).toBe(200)
  expect(resposta?.headers()['x-dev-chamadas-lojas']).toBeUndefined()
  expect(pedidosDoNavegador).toEqual([])
})

test('conferirInvariantes(page) passa no Sobre nós com as lojas e na Home com o mega menu de lojas aberto', async ({
  page,
}) => {
  test.slow()
  await abrir(page, '/sobre-nos')
  await carregarImagensPreguicosas(page)
  await conferirInvariantes(page)

  if (!noCelular(page)) {
    await abrir(page, '/')
    await carregarImagensPreguicosas(page)
    await page.locator('.ts-mega summary', { hasText: 'Lojas Físicas' }).click()
    await expect(page.locator('.ts-mega__lojas')).toBeVisible()
    await conferirInvariantes(page)
  }
})
