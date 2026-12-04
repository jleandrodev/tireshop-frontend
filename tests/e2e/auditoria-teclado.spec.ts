import { expect, test, type Page } from '@playwright/test'
import { PAGINAS_MODELO } from './_paginas-modelo'
import { focoDentroDe, focoEm, focoVisivel, tabAte } from './_teclado'

// T-1307 · REQ-13-06 (RNF-02): os fluxos principais funcionam só com o teclado — Tab, Shift+Tab,
// Enter, Espaço, setas, Home, End e Esc. Nenhum passo usa `click()` nem o mouse. Em cada passo, o
// foco tem contorno visível e não fica atrás de barra fixa (`focoVisivel`, _teclado.ts). O
// computador cobre os menus do cabeçalho, guias, carrosséis e galeria; o menu do celular e o
// painel de filtros, em 390 px.
//
// "Prender o foco" é o do `<dialog>` nativo (T-0112): nenhum elemento fora dele recebe o foco; depois
// do último, o Chromium leva o foco à interface do próprio navegador (no documento, `body`) e de
// volta ao diálogo — por isso `body` é aceito dentro do laço.

function noCelular(page: Page): boolean {
  return (page.viewportSize()?.width ?? 0) < 900
}

async function focoPreso(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const el = document.activeElement
    return !el || el === document.body || Boolean(el.closest('dialog[open]'))
  })
}

async function abrir(page: Page, caminho: string): Promise<void> {
  // Visitante que já aceitou os cookies, como o `verify.py` conferia: o aviso (fixo no pé da tela)
  // encobre o foco até o aceite — Pendência do módulo 13 (backlog T-1422).
  await page.addInitScript(() => {
    try {
      localStorage.setItem('ts-cookies', '{"v":2,"medicao":false}')
    } catch {
      // sem localStorage: o aviso aparece, e o teste acusa
    }
  })
  await page.goto(caminho)
  // A hidratação tem de terminar antes da primeira tecla (os controles são do Vue).
  await page.waitForLoadState('networkidle')
}

test.describe('computador', () => {
  test.beforeEach(({ page }) => {
    test.skip(noCelular(page), 'fluxos do computador (o celular tem o próprio bloco)')
  })

  const DO_ECOMMERCE = PAGINAS_MODELO.filter((p) => p.layout === 'site' && p.status === 200)
  for (const pagina of DO_ECOMMERCE) {
    test(`${pagina.nome}: o primeiro Tab leva a "Pular para o conteúdo", que move o foco ao conteúdo`, async ({
      page,
    }) => {
      await abrir(page, pagina.caminho)

      await page.keyboard.press('Tab')
      await expect(page.getByRole('link', { name: 'Pular para o conteúdo' })).toBeFocused()
      await focoVisivel(page)
      await page.keyboard.press('Enter')
      await expect(page.locator('#conteudo')).toBeFocused()
    })
  }

  test('CA-13-06: da Home ao minicart só com o teclado; Esc devolve o foco ao Comprar', async ({
    page,
  }) => {
    test.slow()
    await abrir(page, '/')

    // Pular para o conteúdo
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Pular para o conteúdo' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#conteudo')).toBeFocused()

    // De volta ao cabeçalho: o mega menu de departamentos, e um aro
    await tabAte(page, '.ts-mega:has(.ts-mega__aros) > summary', { voltando: true })
    await page.keyboard.press('Enter')
    await expect(page.locator('.ts-mega:has(.ts-mega__aros)')).toHaveAttribute('open', '')
    await tabAte(page, '.ts-mega__aros a[href="/c/carros-aro-17"]')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/c\/carros-aro-17$/)
    await page.waitForLoadState('networkidle')

    // Na listagem, um produto
    await tabAte(page, '.ts-card__nome a')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/p\/\d+/)
    await page.waitForLoadState('networkidle')

    // No produto, Comprar → minicart → Esc
    await tabAte(page, 'button.ts-compra__comprar')
    await page.keyboard.press('Enter')
    const minicart = page.getByRole('dialog', { name: 'Seu carrinho' })
    await expect(minicart).toBeVisible()
    expect(await focoDentroDe(page, 'dialog')).toBe(true)
    await focoVisivel(page)
    await page.keyboard.press('Escape')
    await expect(minicart).toBeHidden()
    await expect(page.locator('button.ts-compra__comprar')).toBeFocused()
    await focoVisivel(page)
  })

  test('mega menu: abre com Enter, fecha com Esc e devolve o foco; abrir outro fecha o anterior', async ({
    page,
  }) => {
    await abrir(page, '/')
    const departamentos = page.locator('.ts-mega:has(.ts-mega__aros)')
    const marcas = page.locator('.ts-mega--marcas')

    await tabAte(page, '.ts-mega:has(.ts-mega__aros) > summary')
    await page.keyboard.press('Enter')
    await expect(departamentos).toHaveAttribute('open', '')
    await page.keyboard.press('Escape')
    await expect(departamentos).not.toHaveAttribute('open', '')
    expect(await focoEm(page, '.ts-mega:has(.ts-mega__aros) > summary')).toBe(true)
    await focoVisivel(page)

    await page.keyboard.press('Enter')
    await expect(departamentos).toHaveAttribute('open', '')
    await tabAte(page, '.ts-mega--marcas > summary')
    await page.keyboard.press('Enter')
    await expect(marcas).toHaveAttribute('open', '')
    await expect(departamentos).not.toHaveAttribute('open', '')
  })

  test('guias do filtro de pneus: setas, Home e End; o Tab sai das guias para o painel', async ({
    page,
  }) => {
    await abrir(page, '/')
    const guias = page.locator('.ts-filtro [role="tab"]')
    const total = await guias.count()
    expect(total).toBeGreaterThan(1)

    await tabAte(page, '.ts-filtro [role="tab"][aria-selected="true"]')
    await page.keyboard.press('ArrowRight')
    await expect(guias.nth(1)).toBeFocused()
    await expect(guias.nth(1)).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('End')
    await expect(guias.nth(total - 1)).toBeFocused()
    await page.keyboard.press('Home')
    await expect(guias.nth(0)).toBeFocused()
    await focoVisivel(page)

    await page.keyboard.press('Tab')
    expect(await focoDentroDe(page, '.ts-filtro [role="tabpanel"]:not([hidden])')).toBe(true)
    await focoVisivel(page)
  })

  test('guias de marcas da loja: setas, Home e End; o Tab sai para o painel', async ({ page }) => {
    await abrir(page, '/lojas/curitiba')
    const guias = page.locator('[role="tablist"][aria-label="Tipos de marca"] [role="tab"]')
    const total = await guias.count()

    await tabAte(
      page,
      '[role="tablist"][aria-label="Tipos de marca"] [role="tab"][aria-selected="true"]',
    )
    await page.keyboard.press('ArrowRight')
    await expect(guias.nth(1)).toBeFocused()
    await page.keyboard.press('End')
    await expect(guias.nth(total - 1)).toBeFocused()
    await page.keyboard.press('Home')
    await expect(guias.nth(0)).toBeFocused()

    await page.keyboard.press('Tab')
    expect(await focoDentroDe(page, '#marcas-loja [role="tabpanel"]:not([hidden])')).toBe(true)
    await focoVisivel(page)
  })

  for (const [nome, caminho, raiz] of [
    ['banners da Home', '/', '.ts-hero'],
    ['banners da loja', '/lojas/curitiba', '.ts-pagina--loja'],
  ] as const) {
    test(`carrossel (${nome}): setas e pontos alcançáveis por Tab; o trilho rola com as setas`, async ({
      page,
    }) => {
      await abrir(page, caminho)
      const trilho = page.locator(`${raiz} .ts-banner__trilho`)

      await tabAte(page, `${raiz} .ts-banner__trilho`)
      await page.keyboard.press('ArrowRight')
      await expect
        .poll(() => trilho.evaluate((el) => Math.round(el.scrollLeft / el.clientWidth)))
        .toBe(1)

      // Os controles: seta anterior, os pontos e a próxima, todos pelo Tab. (Passar pelos links
      // dos slides rola o trilho até eles; por isso a posição é zerada pelo primeiro ponto.)
      await tabAte(page, `${raiz} .ts-banner__seta:first-child`)
      await tabAte(page, `${raiz} .ts-banner__ponto`)
      await page.keyboard.press('Enter')
      await expect
        .poll(() => trilho.evaluate((el) => Math.round(el.scrollLeft / el.clientWidth)))
        .toBe(0)
      await tabAte(page, `${raiz} .ts-banner__seta:last-child`)
      await page.keyboard.press('Enter')
      await expect
        .poll(() => trilho.evaluate((el) => Math.round(el.scrollLeft / el.clientWidth)))
        .toBe(1)
    })
  }

  test('galeria: troca de foto pelo teclado, e o giro 360° gira com as setas', async ({ page }) => {
    await abrir(page, '/p/3016/pneu-yokohama-g058-cv-235-55-r18-100v')
    const miniaturas = page.locator('.ts-galeria__mini')

    await tabAte(page, '.ts-galeria__mini:not([aria-pressed="true"])')
    await page.keyboard.press('Enter')
    await expect(miniaturas.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('img.ts-galeria__foto')).toBeVisible()

    await tabAte(page, '.ts-galeria__mini', { voltando: true })
    await page.keyboard.press(' ')
    await expect(miniaturas.nth(0)).toHaveAttribute('aria-pressed', 'true')
    const giro = page.getByRole('img', { name: /Foto em 360 graus/ })
    const quadro = giro.locator('img')
    await expect(quadro).toHaveAttribute('src', /\/01\.webp$/)

    await tabAte(page, '.ts-galeria__palco [role="img"][tabindex="0"]', { voltando: true })
    await page.keyboard.press('ArrowRight')
    await expect(quadro).toHaveAttribute('src', /\/02\.webp$/)
    await page.keyboard.press('ArrowLeft')
    await expect(quadro).toHaveAttribute('src', /\/01\.webp$/)
  })
})

test.describe('celular', () => {
  test.beforeEach(({ page }) => {
    test.skip(!noCelular(page), 'menu do celular e painel de filtros são de 390 px')
  })

  test('menu do celular: abre com Enter, prende o foco, fecha com Esc e devolve o foco', async ({
    page,
  }) => {
    await abrir(page, '/')
    await tabAte(page, 'button[aria-label="Abrir menu"]')
    await page.keyboard.press('Enter')
    const gaveta = page.locator('dialog[open]')
    await expect(gaveta).toBeVisible()

    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab')
      expect(await focoPreso(page), `o foco saiu da gaveta no Tab ${i + 1}`).toBe(true)
    }
    if (!(await focoDentroDe(page, 'dialog[open]'))) await page.keyboard.press('Tab')
    await focoVisivel(page)
    await page.keyboard.press('Escape')
    await expect(gaveta).toHaveCount(0)
    await expect(page.locator('button[aria-label="Abrir menu"]')).toBeFocused()
  })

  test('painel de filtros: abre com Enter, prende o foco, fecha com Esc e devolve o foco', async ({
    page,
  }) => {
    await abrir(page, '/c/pneus-para-carros')
    const filtrar = page.getByRole('button', { name: 'Filtrar' })
    await tabAte(page, '.ts-filtros-barra button:first-of-type')
    await page.keyboard.press('Enter')
    const painel = page.locator('dialog[open]')
    await expect(painel).toBeVisible()

    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab')
      expect(await focoPreso(page), `o foco saiu do painel no Tab ${i + 1}`).toBe(true)
    }
    if (!(await focoDentroDe(page, 'dialog[open]'))) await page.keyboard.press('Tab')
    await focoVisivel(page)
    await page.keyboard.press('Escape')
    await expect(painel).toHaveCount(0)
    await expect(filtrar).toBeFocused()
  })
})
