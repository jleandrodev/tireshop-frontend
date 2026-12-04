import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { EXCECOES_DO_AXE, FRAMES_DE_TERCEIROS } from './_axe-excecoes'
import { botaoDoCarrinho, esperarCarrinhoCarregado, minicart, prepararCarrinho } from './_carrinho'
import { entrarNaDemonstracao } from './_conta'
import { conferirAlvosDeToque } from './_invariantes'
import { PAGINAS_MODELO } from './_paginas-modelo'

// T-1306 · REQ-13-05 (RNF-02): CA-13-05 — nenhuma violação de WCAG 2.2 AA detectável pelo axe em
// cada página-modelo, nos dois tamanhos (projetos `computador` e `celular`), e de novo com os
// estados abertos (menus, minicart, painel de filtros, FAQ, guias) e com vídeo e mapa carregados.
// O relatório de cada análise fica anexado ao resultado do Playwright.

const REGRAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

function noCelular(page: Page): boolean {
  return (page.viewportSize()?.width ?? 0) < 900
}

async function abrir(page: Page, caminho: string): Promise<void> {
  await page.goto(caminho)
  await page.waitForLoadState('networkidle')
}

/** Roda o axe, anexa o relatório e falha com a lista das violações (fora as exceções escritas). */
async function semViolacoes(page: Page, testInfo: TestInfo, estado: string): Promise<void> {
  // O axe não entra nos iframes (todos de terceiros, listados em _axe-excecoes.ts); o elemento
  // `iframe` continua conferido (`frame-title`). Um iframe fora da lista reprova.
  const iframes = await page.locator('iframe').evaluateAll(
    (els, seletores) =>
      els
        .filter((el) => !seletores.some((s) => el.matches(s)))
        .map((el) => el.outerHTML.slice(0, 120)),
    FRAMES_DE_TERCEIROS.map((f) => f.seletor),
  )
  expect(iframes, 'iframe que não é de terceiro conhecido').toEqual([])
  // `runOnly` junto com `iframes`: `options()` substitui o que `withTags` teria posto.
  const resultado = await new AxeBuilder({ page })
    .options({ iframes: false, runOnly: { type: 'tag', values: REGRAS } })
    .analyze()
  await testInfo.attach(`axe-${estado}.json`, {
    body: JSON.stringify(resultado.violations, null, 2),
    contentType: 'application/json',
  })

  const violacoes = resultado.violations.flatMap((violacao) =>
    violacao.nodes
      .filter(
        (no) =>
          !EXCECOES_DO_AXE.some(
            (excecao) => excecao.regra === violacao.id && no.target.join(' ') === excecao.seletor,
          ),
      )
      .map(
        (no) => `${violacao.id} (${violacao.impact}): ${no.target.join(' ')} — ${violacao.help}`,
      ),
  )
  expect(violacoes, `${estado}\n${violacoes.join('\n')}`).toEqual([])
}

test('toda exceção do axe tem regra, seletor e motivo', () => {
  for (const excecao of [
    ...EXCECOES_DO_AXE,
    ...FRAMES_DE_TERCEIROS.map((f) => ({ regra: 'frame', ...f })),
  ]) {
    expect(excecao.regra).not.toBe('')
    expect(excecao.seletor).not.toBe('')
    expect(excecao.motivo.length).toBeGreaterThan(10)
  }
})

for (const pagina of PAGINAS_MODELO) {
  test(`CA-13-05: ${pagina.nome} (${pagina.caminho}) sem violação do axe, alvos de toque ok`, async ({
    page,
  }, testInfo) => {
    test.slow()
    await abrir(page, pagina.caminho)

    await semViolacoes(page, testInfo, pagina.nome)
    await conferirAlvosDeToque(page)
  })
}

// T-1439..T-1445: as telas fora do índice (conta e carrinho) não entram nas páginas-modelo (que
// exigem canônica indexável); o axe passa nelas aqui.
const PAGINAS_FORA_DO_INDICE = [
  '/entrar',
  '/entrar?aba=cadastro',
  '/recuperar-senha',
  '/minha-conta',
  '/minha-conta/pedidos',
  '/minha-conta/pedidos/TS-100377',
  '/minha-conta/dados',
  '/minha-conta/enderecos',
  '/cart',
]

for (const caminho of PAGINAS_FORA_DO_INDICE) {
  test(`CA-13-05: ${caminho} sem violação do axe, alvos de toque ok`, async ({
    page,
  }, testInfo) => {
    test.slow()
    if (caminho.startsWith('/minha-conta')) await entrarNaDemonstracao(page)
    if (caminho === '/cart') await prepararCarrinho(page, [{ produtoId: '3084', quantidade: 2 }])
    await abrir(page, caminho)

    await semViolacoes(page, testInfo, caminho)
    await conferirAlvosDeToque(page)
  })
}

test.describe('com os estados abertos', () => {
  test('mega menu aberto (computador)', async ({ page }, testInfo) => {
    test.skip(noCelular(page), 'o mega menu é do computador; no celular é a gaveta')
    await abrir(page, '/')
    await page.locator('.ts-mega summary', { hasText: 'Departamentos' }).click()

    await semViolacoes(page, testInfo, 'mega-menu')
  })

  test('menu do celular aberto', async ({ page }, testInfo) => {
    test.skip(!noCelular(page), 'a gaveta é do celular')
    await abrir(page, '/')
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    await expect(page.getByRole('dialog').first()).toBeVisible()

    await semViolacoes(page, testInfo, 'menu-celular')
  })

  test('minicart com um item', async ({ page }, testInfo) => {
    await prepararCarrinho(page, [{ produtoId: '3084', quantidade: 1 }])
    await abrir(page, '/')
    await esperarCarrinhoCarregado(page)
    await botaoDoCarrinho(page).click()
    await expect(minicart(page)).toBeVisible()

    await semViolacoes(page, testInfo, 'minicart')
  })

  test('painel de filtros aberto (celular)', async ({ page }, testInfo) => {
    test.skip(!noCelular(page), 'no computador os filtros ficam sempre à vista, já auditados')
    await abrir(page, '/c/pneus-para-carros')
    await page.getByRole('button', { name: 'Filtrar' }).click()
    await expect(page.getByRole('dialog').first()).toBeVisible()

    await semViolacoes(page, testInfo, 'painel-de-filtros')
  })

  test('uma pergunta do FAQ aberta', async ({ page }, testInfo) => {
    await abrir(page, '/')
    // A primeira já abre aberta (Acordeao, T-0109): abre-se a segunda.
    const pergunta = page.locator('#faq .ts-faq__botao').nth(1)
    await pergunta.scrollIntoViewIfNeeded()
    await pergunta.click()
    await expect(pergunta).toHaveAttribute('aria-expanded', 'true')

    await semViolacoes(page, testInfo, 'faq-aberto')
  })

  test('outra guia de marcas na loja', async ({ page }, testInfo) => {
    await abrir(page, '/lojas/curitiba')
    const guias = page.locator('[role="tablist"][aria-label="Tipos de marca"] [role="tab"]')
    await guias.nth(1).click()
    await expect(guias.nth(1)).toHaveAttribute('aria-selected', 'true')

    await semViolacoes(page, testInfo, 'guia-de-marcas')
  })

  test('depois de carregar um vídeo (Sobre nós): o iframe tem title', async ({
    page,
  }, testInfo) => {
    test.slow()
    await abrir(page, '/sobre-nos')
    await page.locator('.ts-sobre-hero a.ts-video__capa').click()
    await expect(page.locator('.ts-sobre-hero iframe')).toHaveAttribute('title', /.+/)

    await semViolacoes(page, testInfo, 'video')
  })

  test('depois de carregar um mapa (loja): o iframe tem title', async ({ page }, testInfo) => {
    test.slow()
    await abrir(page, '/lojas/curitiba')
    await page.locator('#mapa').scrollIntoViewIfNeeded()
    await expect(page.locator('#mapa iframe')).toHaveAttribute('title', /.+/)

    await semViolacoes(page, testInfo, 'mapa')
  })
})
