import { expect, test, type Page } from '@playwright/test'
import { carregarImagensPreguicosas, conferirInvariantes } from './_invariantes'

// T-1109 · REQ-11-04, REQ-11-08, REQ-11-10, REQ-11-11: o Sobre nós no computador (1440 px) e no
// celular (390 px), com e sem JavaScript. Herda as regras `_institucional` do tools/hifi/verify.py.

function noCelular(page: Page): boolean {
  return (page.viewportSize()?.width ?? 0) < 900
}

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

test('CA-11-07: em 390 px tudo empilha — vídeo abaixo do texto, missão antes de visão, fotos em uma coluna, fatos em duas, sem rolagem horizontal', async ({
  page,
}) => {
  test.skip(!noCelular(page), 'só no celular (390 px)')
  await abrir(page)

  const texto = await caixa(page, '.ts-sobre-hero__texto')
  const video = await caixa(page, '.ts-sobre-hero__video')
  expect(video.y).toBeGreaterThanOrEqual(texto.y + texto.height - 1)

  const missao = await caixa(page, 'h2:text-is("Missão da TireShop")')
  const visao = await caixa(page, 'h2:text-is("Nossa visão")')
  expect(visao.y).toBeGreaterThan(missao.y)
  expect(Math.abs(visao.x - missao.x)).toBeLessThan(2)

  const fotos = await page.locator('.ts-sobre-fotos img').all()
  const xs = await Promise.all(fotos.map(async (foto) => (await foto.boundingBox())!.x))
  expect(new Set(xs.map(Math.round)).size).toBe(1)

  const fatos = await page.locator('.ts-sobre-fatos li').all()
  const colunas = new Set(
    await Promise.all(fatos.map(async (fato) => Math.round((await fato.boundingBox())!.x))),
  )
  expect(colunas.size).toBe(2)

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false)
})

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('CA-11-04: as duas capas são links para o YouTube e não há iframe', async ({ page }) => {
    await page.goto('/sobre-nos')

    const capas = page.locator('a.ts-video__capa')
    await expect(capas).toHaveCount(2)
    await expect(capas.nth(0)).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=NUM0AGJL3dU',
    )
    await expect(capas.nth(1)).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=gn6iypnkRhA',
    )
    await expect(page.locator('iframe')).toHaveCount(0)
  })
})

test('CA-11-08: o item "Sobre Nós" do menu e o link "Sobre nós" do rodapé levam a /sobre-nos', async ({
  page,
}) => {
  // Menu: no computador, a barra do cabeçalho; no celular, a gaveta "Menu".
  await abrir(page, '/')
  let menu = page.locator('header')
  if (noCelular(page)) {
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    menu = page.getByRole('dialog', { name: 'Menu' })
  }
  await menu.getByRole('link', { name: 'Sobre Nós', exact: true }).click()
  await expect(page).toHaveURL(/\/sobre-nos$/)
  await expect(page.locator('h1')).toHaveText('Olá, somos a TireShop!')

  // Rodapé: no celular, cada coluna é um `details` fechado.
  await abrir(page, '/')
  const coluna = page.locator('.ts-rodape__coluna').filter({ hasText: 'Atendimento e empresa' })
  if (noCelular(page)) await coluna.locator('summary').click()
  await coluna.getByRole('link', { name: 'Sobre nós', exact: true }).click()
  await expect(page).toHaveURL(/\/sobre-nos$/)
  await expect(page.locator('h1')).toHaveText('Olá, somos a TireShop!')
})

test('a capa abre o player com Enter, só com o teclado', async ({ page }) => {
  await abrir(page)

  await page.locator('.ts-sobre-hero a.ts-video__capa').focus()
  await page.keyboard.press('Enter')

  const iframe = page.locator('.ts-sobre-hero iframe')
  await expect(iframe).toHaveAttribute('title', 'TireShop - A evolução nos conecta com você!')
  await expect(iframe).toBeFocused()
})

test('nenhuma capa de vídeo e nenhuma foto do estoque está quebrada', async ({ page }) => {
  await abrir(page)
  await carregarImagensPreguicosas(page)

  const imagens = page.locator('.ts-video__capa img, .ts-sobre-fotos img')
  await expect(imagens).toHaveCount(5)
  for (const imagem of await imagens.all()) {
    await imagem.scrollIntoViewIfNeeded()
    await expect
      .poll(() => imagem.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0)
  }
})

test('os títulos seguem H1 → H2 → H3, sem pulo de nível', async ({ page }) => {
  await abrir(page)

  const niveis = await page
    .locator('main h1, main h2, main h3, main h4')
    .evaluateAll((titulos) => titulos.map((el) => Number(el.tagName.slice(1))))
  expect(niveis[0]).toBe(1)
  expect(niveis.filter((nivel) => nivel === 1)).toHaveLength(1)
  for (let i = 1; i < niveis.length; i++) {
    expect(niveis[i]! - niveis[i - 1]!).toBeLessThanOrEqual(1)
  }
})

test('conferirInvariantes(page) passa antes e depois de abrir o vídeo', async ({ page }) => {
  test.slow()
  await abrir(page)
  await carregarImagensPreguicosas(page)
  await expect(conferirInvariantes(page)).resolves.toBeUndefined()

  await page.locator('.ts-sobre-hero a.ts-video__capa').click()
  await expect(page.locator('.ts-sobre-hero iframe')).toHaveCount(1)
  await expect(conferirInvariantes(page)).resolves.toBeUndefined()
})
