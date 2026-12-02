import { expect, test, type Page } from '@playwright/test'
import { corDoToken } from './_produto'
import { PAGINAS_MODELO } from './_paginas-modelo'

// T-1314 · REQ-13-14 (RNF-09, RNF-01, ADR 0013): depois dos fluxos que pedem dado pessoal, o
// navegador não guarda nenhum; e em toda página-modelo o verde de ação só aparece nos botões de
// seguir, comprar e confirmar, e o amarelo da marca nunca é texto sobre branco.

const CEP = '80010-000'
const EMAIL = 'cliente@exemplo.com.br'
const WHATSAPP = '41999990000'
const DADOS_PESSOAIS = /80010|cliente@|cliente%40|41999990000|99999-0000/

// Rótulos que podem estar num botão de ação (seguir, comprar, confirmar — ADR 0013).
const ROTULO_DE_ACAO =
  /comprar|buscar|ver |calcular|avise-me|assinar|enviar|entendi|ir para o carrinho|finalizar|continuar|confirmar|aplicar|comparar|tentar de novo|rota|agendar|whatsapp|voltar (ao|à|para)/i

async function guardadoNoNavegador(page: Page) {
  return {
    local: await page.evaluate(() => ({ ...localStorage }) as Record<string, string>),
    sessao: await page.evaluate(() => JSON.stringify({ ...sessionStorage })),
    cookies: JSON.stringify(await page.context().cookies()),
  }
}

async function abrir(page: Page, caminho: string): Promise<void> {
  await page.goto(caminho)
  await page.waitForLoadState('networkidle')
}

test('busca, frete, compra, newsletter e Avise-me não deixam dado pessoal no navegador', async ({
  page,
}) => {
  test.slow()
  const enderecos: string[] = []
  page.on('framenavigated', (quadro) => enderecos.push(quadro.url()))

  // Aceita os cookies, como o visitante faria.
  await abrir(page, '/')
  await page.getByRole('button', { name: 'Entendi' }).click()

  // Busca por medida
  await abrir(page, '/c/pneus-para-carros')
  for (const [campo, valor] of [
    ['#m-largura', '225'],
    ['#m-altura', '45'],
    ['#m-aro', '17'],
  ] as const) {
    const select = page.locator(campo)
    await expect(select).toBeEnabled()
    await select.evaluate((el, escolhido) => {
      const s = el as HTMLSelectElement
      s.value = escolhido
      s.dispatchEvent(new Event('change', { bubbles: true }))
    }, valor)
  }
  await page.getByRole('button', { name: 'Buscar pneus' }).click()
  await expect(page).toHaveURL(/\/c\/225-45-r17/)

  // Frete e compra
  await abrir(page, '/p/3084')
  const compra = page.locator('.ts-compra').first()
  await compra.getByLabel('CEP', { exact: true }).pressSequentially('80010000')
  await compra.getByRole('button', { name: 'Calcular' }).click()
  await expect(compra.locator('.ts-cep [role="status"]')).not.toBeEmpty()
  expect(page.url()).not.toContain('80010')
  await page.locator('button.ts-compra__comprar').click()
  await expect(page.getByRole('dialog', { name: 'Seu carrinho' })).toBeVisible()
  await page.keyboard.press('Escape')

  // Newsletter
  await page.locator('#newsletter-email').fill(EMAIL)
  await page.locator('#newsletter-whatsapp').fill(WHATSAPP)
  await page.getByRole('button', { name: 'Assinar' }).click()
  await expect(page.locator('footer [role="status"]')).not.toBeEmpty()

  // Avise-me
  await abrir(page, '/p/4360')
  const avise = page.locator('form.ts-avise')
  await avise.getByLabel('Seu e-mail').fill(EMAIL)
  await avise.getByRole('button', { name: 'Avise-me' }).click()
  await expect(page.locator('.ts-avise [role="status"]')).toContainText('Pronto')

  const guardado = await guardadoNoNavegador(page)
  expect(Object.keys(guardado.local)).toEqual(['ts-cookies'])
  expect(guardado.sessao).not.toMatch(DADOS_PESSOAIS)
  expect(guardado.cookies).not.toMatch(DADOS_PESSOAIS)
  expect(enderecos.join('\n')).not.toMatch(DADOS_PESSOAIS)

  // O CEP não volta preenchido depois de recarregar.
  await abrir(page, '/p/3084')
  await page.reload()
  await page.waitForLoadState('networkidle')
  await expect(page.locator('.ts-compra').first().getByLabel('CEP', { exact: true })).toHaveValue(
    '',
  )
  expect(CEP).toMatch(DADOS_PESSOAIS)
})

for (const pagina of PAGINAS_MODELO) {
  test.describe(`${pagina.nome} (${pagina.caminho})`, () => {
    test('o verde de ação só é fundo de botão de seguir, comprar ou confirmar', async ({
      page,
    }) => {
      await abrir(page, pagina.caminho)
      const cores = [
        await corDoToken(page, '--ts-acao'),
        await corDoToken(page, '--ts-acao-escuro'),
      ]

      const usos = await page.locator('body *').evaluateAll(
        (elementos, verdes) =>
          elementos
            .filter((el) => verdes.includes(getComputedStyle(el).backgroundColor))
            .map((el) => ({
              etiqueta: el.tagName,
              classe: el.getAttribute('class') ?? '',
              rotulo: (el.getAttribute('aria-label') ?? el.textContent ?? '').trim(),
            })),
        cores,
      )

      const indevidos = usos.filter(
        (uso) =>
          !['A', 'BUTTON'].includes(uso.etiqueta) ||
          !uso.classe.includes('ts-btn--acao') ||
          !ROTULO_DE_ACAO.test(uso.rotulo),
      )
      expect(indevidos).toEqual([])

      if (pagina.layout === 'loja') {
        // Na página de loja, nada usa o verde: nem fundo, nem texto, nem borda (ADR 0009/0013).
        expect(usos).toEqual([])
        const comVerde = await page.locator('body *').evaluateAll(
          (elementos, verdes) =>
            elementos
              .filter((el) => {
                const estilo = getComputedStyle(el)
                return (
                  verdes.includes(estilo.color) ||
                  (parseFloat(estilo.borderTopWidth) > 0 && verdes.includes(estilo.borderTopColor))
                )
              })
              .map((el) => `${el.tagName}.${el.getAttribute('class')}`),
          cores,
        )
        expect(comVerde).toEqual([])
      }
    })

    test('nenhum texto visível é amarelo sobre fundo branco', async ({ page }) => {
      await abrir(page, pagina.caminho)
      const amarelo = await corDoToken(page, '--ts-brand')
      const branco = await corDoToken(page, '--ts-paper')

      const amarelos = await page.locator('body *').evaluateAll(
        (elementos, [marca, papel]) =>
          elementos
            .filter((el) => {
              const temTexto = [...el.childNodes].some(
                (no) => no.nodeType === Node.TEXT_NODE && no.textContent?.trim(),
              )
              if (!temTexto || el.getClientRects().length === 0) return false
              if (getComputedStyle(el).color !== marca) return false
              // O fundo é o do primeiro ancestral que pinta; sem nenhum, é o papel (branco).
              let no: Element | null = el
              while (no) {
                const fundo = getComputedStyle(no).backgroundColor
                if (fundo !== 'rgba(0, 0, 0, 0)') return fundo === papel
                no = no.parentElement
              }
              return true
            })
            .map((el) => `${el.tagName}.${el.getAttribute('class')}: ${el.textContent?.trim()}`),
        [amarelo, branco] as const,
      )
      expect(amarelos).toEqual([])
    })
  })
}
