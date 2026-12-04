import { expect, test, type APIRequestContext } from '@playwright/test'
import { urlDaApi } from './_api'

// T-1227 · REQ-12-08, REQ-12-09, REQ-12-21, REQ-12-24 (ADR 0009, CA-12-10): a página de loja é
// independente do e-commerce, nas 5 lojas e na loja sem banners, no computador e no celular. A
// lista de slugs vem de `GET /lojas` (o mock). Exceções registradas nas Pendências: o link
// "Política de Privacidade" do rodapé e os links dentro do texto de apoio da liveSEO.

async function osSlugs(request: APIRequestContext): Promise<string[]> {
  const resposta = await request.get(urlDaApi('/lojas'))
  expect(resposta.ok()).toBe(true)
  const { lojas } = (await resposta.json()) as { lojas: { slug: string }[] }
  expect(lojas).toHaveLength(5)
  return [...lojas.map((loja) => loja.slug), 'curitiba-sem-banners']
}

const DO_E_COMMERCE = [
  '.ts-header',
  '.ts-nav',
  '.ts-topbar',
  '#busca-por-medida',
  '.ts-busca',
  '.ts-minicart',
  '.ts-rodape',
  '#avaliacoes',
  '.ts-faixa-avaliacoes',
  '.ts-migalhas',
  'form.ts-filtro',
  'form.ts-filtro-compacto',
  '.ts-mega',
]

const FRASES_PROIBIDAS = [
  'cobrimos qualquer oferta',
  'cobre qualquer oferta',
  'compre na loja online',
  'compre online e instale',
  'outras lojas',
]

test('CA-12-10: nenhuma página de loja tem cabeçalho, rodapé, busca, minicart, faixa, migalhas ou contatos do e-commerce', async ({
  page,
  request,
}) => {
  test.slow()
  for (const slug of await osSlugs(request)) {
    const pedidos: string[] = []
    const ouvir = (pedido: { url: () => string }) => pedidos.push(new URL(pedido.url()).pathname)
    page.on('request', ouvir)
    const resposta = await page.goto(`/lojas/${slug}`)
    await page.waitForLoadState('networkidle')
    page.off('request', ouvir)

    expect(resposta?.status(), slug).toBe(200)
    for (const seletor of DO_E_COMMERCE) {
      await expect(page.locator(seletor), `${slug}: ${seletor}`).toHaveCount(0)
    }

    const html = await page.content()
    expect(html, slug).not.toContain('3317-2251')
    expect(html, slug).not.toContain('554133172251')

    const paraAHome = page.locator('a[href="/"]')
    await expect(paraAHome, slug).toHaveCount(1)
    await expect(paraAHome, slug).toHaveClass(/ts-lojahead__logo/)

    // Fora do texto da liveSEO e da Política de Privacidade, nenhum link para o e-commerce.
    const internos = await page.evaluate(() =>
      [...document.querySelectorAll('a[href]')]
        .filter((link) => !link.closest('.ts-seo__corpo'))
        .map((link) => new URL((link as HTMLAnchorElement).href).pathname),
    )
    const doSite = internos.filter((caminho) => /^\/(c|p|comparar)(\/|$)/.test(caminho))
    expect(doSite, slug).toEqual([])
    // T-1707: o rodapé e o aviso de cookies levam à mesma Política de Privacidade.
    expect([...new Set(internos.filter((caminho) => caminho.startsWith('/ajuda/')))], slug).toEqual(
      ['/ajuda/privacidade'],
    )

    const textoVisivel = (await page.locator('body').innerText()).toLowerCase()
    const alternativos = (
      await page.locator('[alt]').evaluateAll((els) => els.map((el) => el.getAttribute('alt')))
    )
      .join(' ')
      .toLowerCase()
    for (const frase of FRASES_PROIBIDAS) {
      expect(textoVisivel, `${slug}: ${frase}`).not.toContain(frase)
      expect(alternativos, `${slug}: ${frase}`).not.toContain(frase)
    }
    await expect(page.locator('.ts-btn--acao'), slug).toHaveCount(0)

    const whatsappDaLoja = await page
      .locator('header.ts-lojahead a[href^="https://wa.me/"]')
      .getAttribute('href')
    await expect(page.locator('a.ts-fab'), slug).toHaveAttribute('href', whatsappDaLoja!)
    const ddd = whatsappDaLoja!.slice('https://wa.me/55'.length, 'https://wa.me/55'.length + 2)
    await expect(page.locator('.ts-lojahead__contato'), slug).toContainText(`(${ddd})`)

    expect(
      // Só os pedidos à API: no dev, o Vite também baixa os módulos de todas as layers.
      pedidos.filter((caminho) =>
        /^\/api\/mock\/(navegacao|carrinho|avaliacoes)(\/|$)/.test(caminho),
      ),
      slug,
    ).toEqual([])
  }
})
