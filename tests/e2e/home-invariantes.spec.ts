import { expect, test, type Page } from '@playwright/test'
import { abrirHome, ofertas, secaoDeLojas } from './_home'
import { carregarImagensPreguicosas, conferirInvariantes } from './_invariantes'

// T-0915 · REQ-09-02, REQ-09-03, REQ-09-04, REQ-09-06, REQ-09-12, REQ-09-18: a Home passa nos
// invariantes comuns nos dois tamanhos (computador 1440 e celular 390), e nas regras de `_home`
// do tools/hifi/verify.py.

const TRILHOS =
  '.ts-banner__trilho, ol.ts-lojas, .ts-marcas, .ts-depoimentos .ts-carrossel__trilho, ul.ts-blog'

function soNoCelular(nome: string) {
  test.skip(nome !== 'celular', 'só roda no projeto celular (390px)')
}

function posicoesDosTrilhos(page: Page): Promise<number[]> {
  return page.locator(TRILHOS).evaluateAll((trilhos) => trilhos.map((el) => el.scrollLeft))
}

test('conferirInvariantes(page) passa', async ({ page }) => {
  test.slow()
  await abrirHome(page)
  await carregarImagensPreguicosas(page)

  await expect(conferirInvariantes(page)).resolves.toBeUndefined()
})

test('nenhum carrossel (banners, lojas, marcas, depoimentos, blog) muda de posição em 8 segundos sem interação', async ({
  page,
}) => {
  test.slow()
  await abrirHome(page)
  await expect(page.locator('#avaliacoes .ts-nota')).toBeVisible()
  const antes = await posicoesDosTrilhos(page)
  expect(antes).toHaveLength(5)

  await page.waitForTimeout(8_000)

  expect(await posicoesDosTrilhos(page)).toEqual(antes)
  await expect(page.locator('.ts-banner__ponto').first()).toHaveAttribute('aria-current', 'true')
})

test('o banner anda pelo teclado (trilho focado, seta para a direita) e os pontos têm alvo de pelo menos 24 px', async ({
  page,
}) => {
  await abrirHome(page)
  const trilho = page.locator('.ts-banner__trilho')

  await trilho.focus()
  await page.keyboard.press('ArrowRight')

  await expect
    .poll(() => trilho.evaluate((el) => Math.round(el.scrollLeft / el.clientWidth)))
    .toBe(1)
  await expect(page.locator('.ts-banner__ponto').nth(1)).toHaveAttribute('aria-current', 'true')
  for (const ponto of await page.locator('.ts-banner__ponto').all()) {
    const caixa = (await ponto.boundingBox())!
    expect(Math.min(caixa.width, caixa.height)).toBeGreaterThanOrEqual(24)
  }
})

test('o primeiro banner é a maior imagem da primeira dobra e tem fetchpriority="high"', async ({
  page,
}) => {
  await abrirHome(page)

  const imagens = await page.locator('img').evaluateAll((todas) =>
    todas
      .map((img) => {
        const caixa = img.getBoundingClientRect()
        return {
          src: (img as HTMLImageElement).currentSrc,
          area: caixa.width * caixa.height,
          visivel:
            caixa.top < window.innerHeight &&
            caixa.bottom > 0 &&
            caixa.left < window.innerWidth &&
            caixa.right > 0,
          prioridade: img.getAttribute('fetchpriority'),
        }
      })
      .filter((img) => img.visivel && img.area > 0)
      .sort((a, b) => b.area - a.area),
  )
  expect(imagens[0]?.src).toContain('ofertas-aro')
  expect(imagens[0]?.prioridade).toBe('high')
})

test('não há salto de layout ao carregar os blocos (espaços reservados)', async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __cls: number }).__cls = 0
    new PerformanceObserver((lista) => {
      for (const entrada of lista.getEntries() as unknown as {
        value: number
        hadRecentInput: boolean
      }[]) {
        if (!entrada.hadRecentInput) (window as unknown as { __cls: number }).__cls += entrada.value
      }
    }).observe({ type: 'layout-shift', buffered: true })
  })
  await abrirHome(page)
  await expect(ofertas(page).locator('.ts-card').first()).toBeVisible()
  await page.waitForTimeout(500)

  const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls)
  expect(cls).toBeLessThan(0.1)
})

test.describe('no celular (390×844)', () => {
  test.beforeEach(({}, testInfo) => soNoCelular(testInfo.project.name))

  test('CA-09-03: o banner usa a arte de 390×290 e o campo de largura do filtro está inteiro acima de 844 px', async ({
    page,
  }) => {
    await abrirHome(page)

    const banner = page.locator('.ts-banner__slide img').first()
    expect(await banner.evaluate((img) => (img as HTMLImageElement).currentSrc)).toContain(
      'ofertas-aro-m',
    )
    const caixaDoBanner = (await banner.boundingBox())!
    expect(Math.round(caixaDoBanner.width)).toBe(390)
    expect(Math.round(caixaDoBanner.height)).toBe(290)
    const largura = (await page.locator('#m-largura').boundingBox())!
    expect(largura.y + largura.height).toBeLessThanOrEqual(844)
  })

  test('"Ofertas da semana" mostra 6 cards em 3 linhas de 2', async ({ page }) => {
    await abrirHome(page)

    const cards = ofertas(page).locator('.ts-card')
    await expect(cards).toHaveCount(8)
    const visiveis = await cards.evaluateAll((els) =>
      els
        .filter((el) => getComputedStyle(el).display !== 'none')
        .map((el) => Math.round(el.getBoundingClientRect().top)),
    )
    expect(visiveis).toHaveLength(6)
    expect(new Set(visiveis).size).toBe(3)
  })

  for (const [nome, secao, proximo, anterior] of [
    ['lojas', 'section#lojas', 'Próxima loja', 'Loja anterior'],
    ['blog', 'section:has(h2:text-is("Guia do Pneu"))', 'Próximo artigo', 'Artigo anterior'],
  ] as const) {
    test(`${nome}: o carrossel anda pelas setas e pelo gesto de arraste (rolagem horizontal)`, async ({
      page,
    }) => {
      await abrirHome(page)
      const bloco = page.locator(secao)
      const trilho = bloco.locator('ol.ts-lojas, ul.ts-blog')
      await trilho.scrollIntoViewIfNeeded()
      await expect(bloco.getByRole('button', { name: anterior })).toBeDisabled()

      await bloco.getByRole('button', { name: proximo }).click()
      await expect.poll(() => trilho.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
      await expect(bloco.getByRole('button', { name: anterior })).toBeEnabled()

      await bloco.getByRole('button', { name: anterior }).click()
      await expect.poll(() => trilho.evaluate((el) => el.scrollLeft)).toBe(0)

      const caixa = (await trilho.boundingBox())!
      await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2)
      await page.mouse.wheel(caixa.width, 0)
      await expect.poll(() => trilho.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
      await expect(bloco.getByRole('button', { name: anterior })).toBeEnabled()
    })
  }

  test('fluxo completo: escolher 225/45 R17 no filtro leva à categoria da medida', async ({
    page,
  }) => {
    await abrirHome(page)
    await expect(secaoDeLojas(page)).toHaveCount(1)

    for (const [campo, valor] of [
      ['#m-largura', '225'],
      ['#m-altura', '45'],
      ['#m-aro', '17'],
    ] as const) {
      await expect(page.locator(campo)).toBeEnabled()
      await page.locator(campo).selectOption({ value: valor })
    }
    await page.getByRole('button', { name: 'Buscar pneus' }).click()

    await expect(page).toHaveURL('/c/225-45-r17')
    await expect(page.locator('h1')).toBeVisible()
  })
})
