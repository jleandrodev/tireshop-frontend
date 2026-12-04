import { expect, test, type Page } from '@playwright/test'
import { carregarImagensPreguicosas } from './_invariantes'
import { PAGINAS_MODELO } from './_paginas-modelo'

// T-1308 · REQ-13-08 (RNF-03, ADR 0012): em toda página-modelo, nos dois tamanhos — imagens com
// dimensões e `alt`, `lazy` fora da primeira dobra, a imagem do LCP com prioridade, nada de
// terceiros (iframe, YouTube, Google Maps) antes de uma ação, CLS até 0,1 e nenhum carrossel
// andando sozinho.
// T-1431 (ADR 0012, revisão): a exceção é o mapa — nas páginas de loja e no hub ele aparece
// direto, como no protótipo, num `iframe` com `loading="lazy"`. Vídeo e o resto, como antes.

const TERCEIROS = /youtube|ytimg|google\.com\/maps|gstatic/
const PAGINAS_COM_MAPA = /^\/lojas(\/|$)/
// Só pedidos que saem do próprio site contam (o ícone local `youtube.svg` não é terceiro).
const ehDeTerceiro = (url: string) =>
  !['localhost', '127.0.0.1'].includes(new URL(url).hostname) && TERCEIROS.test(url)

async function abrirMedindo(page: Page, caminho: string): Promise<string[]> {
  const pedidosDeTerceiros: string[] = []
  page.on('request', (pedido) => {
    if (ehDeTerceiro(pedido.url())) pedidosDeTerceiros.push(pedido.url())
  })
  // CLS e LCP registrados desde o início da carga (o observador entra antes do primeiro script).
  await page.addInitScript(() => {
    const registro = { cls: 0, lcp: null as Element | null, saltos: [] as string[] }
    ;(window as unknown as { __medidas: typeof registro }).__medidas = registro
    new PerformanceObserver((lista) => {
      for (const entrada of lista.getEntries() as Array<
        PerformanceEntry & { value: number; hadRecentInput: boolean }
      >) {
        if (entrada.hadRecentInput) continue
        registro.cls += entrada.value
        type Fonte = { node: Node | null; previousRect: DOMRect; currentRect: DOMRect }
        for (const fonte of (entrada as unknown as { sources?: Fonte[] }).sources ?? []) {
          const el = fonte.node instanceof Element ? fonte.node : fonte.node?.parentElement
          const de = fonte.previousRect
          const para = fonte.currentRect
          if (el)
            registro.saltos.push(
              `${entrada.value.toFixed(3)} aos ${Math.round(entrada.startTime)} ms ${el.tagName}.${el.className} ` +
                `y ${de.y}->${para.y} altura ${de.height}->${para.height}`,
            )
        }
      }
    }).observe({ type: 'layout-shift', buffered: true })
    new PerformanceObserver((lista) => {
      const ultima = lista.getEntries().at(-1) as
        (PerformanceEntry & { element: Element | null }) | undefined
      if (ultima) registro.lcp = ultima.element
    }).observe({ type: 'largest-contentful-paint', buffered: true })
  })
  await page.goto(caminho)
  await page.waitForLoadState('networkidle')
  return pedidosDeTerceiros
}

for (const pagina of PAGINAS_MODELO) {
  test.describe(`${pagina.nome} (${pagina.caminho})`, () => {
    test('toda img tem width, height e alt, e nenhuma está quebrada', async ({ page }) => {
      test.slow()
      await abrirMedindo(page, pagina.caminho)
      await carregarImagensPreguicosas(page)

      const problemas = await page.locator('img').evaluateAll((imagens) =>
        (imagens as HTMLImageElement[]).flatMap((img) => {
          const erros: string[] = []
          if (!img.hasAttribute('alt')) erros.push('sem alt')
          if (!img.getAttribute('width') || !img.getAttribute('height')) erros.push('sem dimensões')
          const semCaixa = img.getClientRects().length === 0
          if (!semCaixa && (!img.complete || img.naturalWidth === 0)) erros.push('quebrada')
          return erros.map((erro) => `${erro}: ${img.getAttribute('src')}`)
        }),
      )
      expect(problemas).toEqual([])
    })

    test('imagem que começa abaixo da primeira dobra é lazy; a do LCP não é, e tem prioridade', async ({
      page,
    }) => {
      await abrirMedindo(page, pagina.caminho)

      const abaixoSemLazy = await page.locator('img').evaluateAll((imagens) =>
        (imagens as HTMLImageElement[])
          .filter((img) => {
            const caixa = img.getBoundingClientRect()
            return img.getClientRects().length > 0 && caixa.top + scrollY >= innerHeight
          })
          .filter((img) => img.getAttribute('loading') !== 'lazy')
          // As imagens prioritárias da página podem cair abaixo da dobra no celular.
          .filter((img) => img.getAttribute('fetchpriority') !== 'high')
          .map((img) => img.getAttribute('src')),
      )
      expect(abaixoSemLazy, 'abaixo da dobra sem loading="lazy"').toEqual([])

      // No máximo a primeira fileira de cards (3) ou a imagem principal da página.
      expect(await page.locator('img[fetchpriority="high"]').count()).toBeLessThanOrEqual(4)

      if (!pagina.lcp) return
      const lcp = await page.evaluate(() => {
        const el = (window as unknown as { __medidas: { lcp: Element | null } }).__medidas.lcp
        const img = el instanceof HTMLImageElement ? el : el?.querySelector('img')
        return img
          ? {
              src: img.getAttribute('src'),
              loading: img.getAttribute('loading'),
              prioridade: img.getAttribute('fetchpriority'),
            }
          : null
      })
      // Se o maior elemento da primeira dobra é texto (pode ser, no celular), não há imagem a conferir.
      if (lcp) {
        expect(lcp.loading, `LCP ${lcp.src} é lazy`).not.toBe('lazy')
        expect(lcp.prioridade, `LCP ${lcp.src} sem fetchpriority="high"`).toBe('high')
      }
    })

    if (PAGINAS_COM_MAPA.test(pagina.caminho)) {
      test('CA-13-07: o único iframe é o do mapa, lazy; nada do YouTube antes de uma ação', async ({
        page,
      }) => {
        test.slow()
        const pedidos = await abrirMedindo(page, pagina.caminho)
        await carregarImagensPreguicosas(page)

        const iframes = page.locator('iframe')
        await expect(iframes).toHaveCount(1)
        await expect(iframes).toHaveAttribute('src', /^https:\/\/www\.google\.com\/maps/)
        await expect(iframes).toHaveAttribute('loading', 'lazy')
        expect(pedidos.filter((url) => /youtube|ytimg/.test(url))).toEqual([])
      })
    } else {
      test('CA-13-07: nenhum iframe e nenhum pedido a terceiros ao abrir, nem depois de rolar até o fim', async ({
        page,
      }) => {
        test.slow()
        const pedidos = await abrirMedindo(page, pagina.caminho)

        await expect(page.locator('iframe')).toHaveCount(0)
        await carregarImagensPreguicosas(page)
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
        await page.waitForTimeout(300)
        await expect(page.locator('iframe')).toHaveCount(0)
        expect(pedidos).toEqual([])
      })
    }

    test('CLS da carga em até 0,1', async ({ page }) => {
      // Só contra o build (`pnpm test:e2e:producao`): no servidor de desenvolvimento o Vite troca
      // as folhas de estilo durante a hidratação, e o texto pula uma vez que não existe no ar.
      test.skip(process.env.E2E_PRODUCAO !== '1', 'o CLS é medido no build de produção')
      await abrirMedindo(page, pagina.caminho)
      await page.waitForTimeout(500)

      const { cls, saltos } = await page.evaluate(
        () => (window as unknown as { __medidas: { cls: number; saltos: string[] } }).__medidas,
      )
      expect(cls, saltos.join('\n')).toBeLessThanOrEqual(0.1)
    })

    test('nenhum carrossel muda de posição sozinho em 6 segundos', async ({ page }) => {
      test.slow()
      await abrirMedindo(page, pagina.caminho)
      // Só os trilhos já presentes no começo: um que chegue depois (dado lido no navegador) não
      // "andou", apareceu.
      const trilhos = await page
        .locator('[class*="trilho"], ol.ts-lojas, .ts-marcas, ul.ts-blog')
        .elementHandles()
      const posicoes = () => Promise.all(trilhos.map((t) => t.evaluate((el) => el.scrollLeft)))

      const antes = await posicoes()
      await page.waitForTimeout(6_000)
      expect(await posicoes()).toEqual(antes)
    })
  })
}
