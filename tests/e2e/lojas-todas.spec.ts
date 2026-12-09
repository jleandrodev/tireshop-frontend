import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { carregarImagensPreguicosas, conferirInvariantes } from './_invariantes'
import { urlDaApi } from './_api'

// T-1228 · REQ-12-10, REQ-12-11, REQ-12-13, REQ-12-14, REQ-12-15, REQ-12-16, REQ-12-23: as 5
// lojas (os slugs de `GET /lojas`) e a loja sem banners, no computador (1440 px) e no celular
// (390 px). Herda as regras `_loja` do tools/hifi/verify.py.

type Resumo = { slug: string; cidade: string; agendamentoUrl: string | null }

async function asLojas(request: APIRequestContext): Promise<Resumo[]> {
  const resposta = await request.get(urlDaApi('/lojas'))
  expect(resposta.ok()).toBe(true)
  const { lojas } = (await resposta.json()) as { lojas: Resumo[] }
  expect(lojas).toHaveLength(5)
  return lojas
}

function noCelular(page: Page): boolean {
  return (page.viewportSize()?.width ?? 0) < 900
}

async function abrir(page: Page, slug: string) {
  const resposta = await page.goto(`/lojas/${slug}`)
  await page.waitForLoadState('networkidle')
  return resposta
}

async function semBotaoPassandoDoCard(page: Page, cartoes: string, rotulo: string): Promise<void> {
  for (const card of await page.locator(cartoes).all()) {
    await card.scrollIntoViewIfNeeded()
    const borda = (await card.boundingBox())!
    for (const botao of await card.locator('.ts-btn').all()) {
      const b = (await botao.boundingBox())!
      expect(b.x, rotulo).toBeGreaterThanOrEqual(borda.x - 0.5)
      expect(b.x + b.width, rotulo).toBeLessThanOrEqual(borda.x + borda.width + 0.5)
    }
  }
}

async function colunas(page: Page, seletor: string): Promise<number> {
  const xs = await Promise.all(
    (await page.locator(seletor).all()).map(async (item) =>
      Math.round((await item.boundingBox())!.x),
    ),
  )
  return new Set(xs).size
}

test('cada loja abre com 200, um H1 com a cidade e "pneus" a até 460 px, banners, serviços, marcas e "Agendar" só onde há URL', async ({
  page,
  request,
}) => {
  test.slow()
  for (const loja of await asLojas(request)) {
    const resposta = await abrir(page, loja.slug)

    expect(resposta?.status(), loja.slug).toBe(200)
    const h1 = page.locator('h1')
    await expect(h1, loja.slug).toHaveCount(1)
    await expect(h1, loja.slug).toContainText(loja.cidade)
    await expect(h1, loja.slug).toContainText('pneus')
    expect((await h1.boundingBox())!.y, loja.slug).toBeLessThanOrEqual(460)

    expect(await page.locator('.ts-banner__slide').count(), loja.slug).toBeGreaterThanOrEqual(2)
    expect(await page.locator('li.ts-servico').count(), loja.slug).toBeGreaterThanOrEqual(10)
    const logo = page.locator('#marcas-loja [role="tabpanel"]:not([hidden]) img').first()
    await logo.scrollIntoViewIfNeeded()
    await expect
      .poll(() => logo.evaluate((el) => (el as HTMLImageElement).naturalWidth), {
        message: loja.slug,
      })
      .toBeGreaterThan(0)

    const agendar = page.getByRole('link', { name: /Agendar/ })
    if (loja.agendamentoUrl) {
      await expect(agendar.first(), loja.slug).toHaveAttribute('href', loja.agendamentoUrl)
    } else {
      await expect(agendar, loja.slug).toHaveCount(0)
    }
    await expect(page.locator('#vitrine').getByRole('button', { name: /Comprar/ })).toHaveCount(0)
  }
})

test('o texto da liveSEO só em Curitiba e São Paulo; o FAQ, só nas outras três', async ({
  page,
  request,
}) => {
  test.slow()
  const comTexto = ['curitiba', 'sao-paulo']
  for (const loja of await asLojas(request)) {
    await abrir(page, loja.slug)

    if (comTexto.includes(loja.slug)) {
      await expect(page.locator('#sobre-a-loja .ts-seo'), loja.slug).toHaveCount(1)
      await expect(page.locator('.ts-faq'), loja.slug).toHaveCount(0)
    } else {
      await expect(page.locator('#sobre-a-loja'), loja.slug).toHaveCount(0)
      await expect(page.locator('#faq .ts-faq'), loja.slug).toHaveCount(1)
    }
  }
})

test('as guias de marcas funcionam com o teclado em todas as lojas', async ({ page, request }) => {
  test.slow()
  for (const loja of await asLojas(request)) {
    await abrir(page, loja.slug)

    const guias = page.locator('[role="tablist"][aria-label="Tipos de marca"] [role="tab"]')
    await expect(guias.first(), loja.slug).toContainText('Pneus')
    await expect(guias.first(), loja.slug).toHaveAttribute('aria-selected', 'true')
    await guias.first().focus()
    await page.keyboard.press('ArrowRight')
    await expect(guias.nth(1), loja.slug).toBeFocused()
    await expect(guias.nth(1), loja.slug).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('End')
    await expect(guias.last(), loja.slug).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Home')
    await expect(guias.first(), loja.slug).toHaveAttribute('aria-selected', 'true')
    await expect(
      page.locator('#marcas-loja [role="tabpanel"]:not([hidden])'),
      loja.slug,
    ).toHaveCount(1)
  }
})

test('CA-12-13: em 390 px, cards de contato em 1 coluna, vitrine em 2, nenhum botão fora do card e sem rolagem horizontal', async ({
  page,
  request,
}) => {
  test.skip(!noCelular(page), 'só no celular (390 px)')
  test.slow()
  for (const loja of await asLojas(request)) {
    await abrir(page, loja.slug)

    expect(await colunas(page, '.ts-loja-info__card'), loja.slug).toBe(1)
    expect(await colunas(page, '#vitrine article.ts-card'), loja.slug).toBe(2)
    await semBotaoPassandoDoCard(page, '.ts-loja-info__card', loja.slug)
    await semBotaoPassandoDoCard(page, '#vitrine article.ts-card', loja.slug)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      ),
      loja.slug,
    ).toBe(false)
  }
})

test('Ajuste do cliente (01/12): no celular, o topo da loja mostra "Solicite orçamento" (e só ele)', async ({
  page,
  request,
}) => {
  test.skip(!noCelular(page), 'só no celular (390 px)')
  for (const loja of await asLojas(request)) {
    await abrir(page, loja.slug)

    const topo = page.locator('header.ts-lojahead')
    const orcamento = topo.getByRole('link', { name: 'Solicite orçamento' })
    await expect(orcamento, loja.slug).toBeVisible()
    await expect(orcamento, loja.slug).toHaveAttribute('href', /Orcamento/)
    const caixa = (await orcamento.boundingBox())!
    expect(caixa.x + caixa.width, loja.slug).toBeLessThanOrEqual(390)
    expect(caixa.height, loja.slug).toBeGreaterThanOrEqual(44)
    await expect(topo.getByRole('link', { name: 'Agendar serviço' }), loja.slug).toBeHidden()
  }
})

test('no celular, o carrossel troca pelos pontos (24 px ou mais) e pelo arraste, e não anda sozinho em 6 segundos', async ({
  page,
}) => {
  test.skip(!noCelular(page), 'só no celular (390 px)')
  await abrir(page, 'curitiba')

  const trilho = page.locator('.ts-banner--faixa .ts-banner__trilho')
  const pontos = page.locator('.ts-banner--faixa .ts-banner__ponto')
  await expect(pontos).toHaveCount(3)
  for (const ponto of await pontos.all()) {
    const caixa = (await ponto.boundingBox())!
    expect(Math.min(caixa.width, caixa.height)).toBeGreaterThanOrEqual(24)
  }

  await page.waitForTimeout(6000)
  expect(await trilho.evaluate((el) => el.scrollLeft)).toBe(0)
  await expect(pontos.first()).toHaveAttribute('aria-current', 'true')

  await pontos.nth(1).click()
  await expect(pontos.nth(1)).toHaveAttribute('aria-current', 'true')
  await expect.poll(() => trilho.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)

  // O arraste de dedo vira rolagem horizontal do trilho (scroll-snap); o ponto acompanha.
  await trilho.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: 'instant' }))
  await expect(pontos.nth(2)).toHaveAttribute('aria-current', 'true')
})

test('conferirInvariantes(page) passa nas 5 lojas e na loja sem banners', async ({
  page,
  request,
}) => {
  test.slow()
  const slugs = [...(await asLojas(request)).map((loja) => loja.slug), 'curitiba-sem-banners']
  for (const slug of slugs) {
    await abrir(page, slug)
    await carregarImagensPreguicosas(page)
    try {
      await conferirInvariantes(page)
    } catch (erro) {
      throw new Error(`${slug}: ${(erro as Error).message}`)
    }
  }
})
