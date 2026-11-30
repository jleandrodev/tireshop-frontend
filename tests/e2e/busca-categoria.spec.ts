import type { Locator } from '@playwright/test'
import { expect, test } from '@playwright/test'

// T-0512 · REQ-05-08, REQ-05-09: a página da categoria (`/c/[slug]`) abre com o filtro de pneus
// (`FiltroPneus`, T-0508/T-0509) já preenchido — a medida ou o aro vêm do próprio slug
// (`filtroInicial`/`abaInicialDaBusca`, T-0512/T-0307). As opções de medida são buscadas no
// servidor junto com a página (`useBuscaPneu({ lazy: false })` só nesta rota, decidido no layout
// padrão, T-0511) — por isso os testes de pré-seleção leem o HTML do servidor (`request`), sem
// esperar JS.

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'computador', 'só roda no projeto computador (1440px)')
})

// Achado rodando de verdade (não é bug do `FiltroPneus`): `locator.selectOption(valor)` no
// `#m-largura`/`#m-altura`/`#m-aro` (o painel "Por medida", ativo desde o SSR) trava 30s dizendo
// "option being selected is not enabled" mesmo com a option claramente habilitada (confirmado
// por `outerHTML`/`isDisabled()` no momento exato da chamada) — `selectOption({ index })` e
// setar `.value` direto funcionam. Não reproduz no painel "Por aro" (ativado por clique, não já
// ativo no SSR), então é alguma corrida de hidratação específica do Chromium deste projeto com
// o painel que já nasce visível — não um valor por tipo errado (testado largura/altura como
// `number` e como `String(valor)`, sem diferença). Contornado aqui; primeiro select nativo
// (por valor) deste projeto num e2e — T-0513 provavelmente precisa do mesmo contorno.
async function selecionar(select: Locator, valor: string): Promise<void> {
  await select.evaluate((el, v) => {
    const elemento = el as HTMLSelectElement
    elemento.value = v
    elemento.dispatchEvent(new Event('change', { bubbles: true }))
  }, valor)
}

test.describe('filtro de pneus na página da categoria', () => {
  test('CA-05-06: o HTML do servidor de /c/225-45-r17 traz 225, 45 e 17 selecionados', async ({
    request,
  }) => {
    const resposta = await request.get('/c/225-45-r17')
    const html = await resposta.text()

    expect(resposta.status()).toBe(200)
    expect(html).toMatch(/id="aba-medida"[^>]*aria-selected="true"/)
    expect(html).toMatch(/<option value="225" selected>225<\/option>/)
    expect(html).toMatch(/<option value="45" selected>45<\/option>/)
    expect(html).toMatch(/<option value="17" selected>17<\/option>/)
  })

  test('CA-05-07: /c/carros-aro-17 abre na aba "Por aro", com "Aro 17" selecionado', async ({
    request,
  }) => {
    const resposta = await request.get('/c/carros-aro-17')
    const html = await resposta.text()

    expect(html).toMatch(/id="aba-aro"[^>]*aria-selected="true"/)
    expect(html).toMatch(/<option value="17" selected> Aro 17<\/option>/)
  })

  test('/c/pneus-para-carros abre na aba "Por medida", com os campos vazios mostrando o exemplo', async ({
    page,
  }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    await expect(page.locator('#aba-medida')).toHaveAttribute('aria-selected', 'true')
    const largura = page.locator('#m-largura')
    await expect(largura).toHaveValue('')
    expect(await largura.locator('option:disabled').textContent()).toBe('225')
  })

  test('CA-05-01: de /c/pneus-para-carros, escolher 225, 45 e 17 e buscar leva a /c/225-45-r17', async ({
    page,
  }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    await selecionar(page.locator('#m-largura'), '225')
    await selecionar(page.locator('#m-altura'), '45')
    await selecionar(page.locator('#m-aro'), '17')
    await page.getByRole('button', { name: 'Buscar pneus' }).click()

    await expect(page).toHaveURL('/c/225-45-r17')
  })

  test('CA-05-04: pela aba "Por aro", "Aro 17" e "225/45" levam a /c/225-45-r17', async ({
    page,
  }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    await page.getByRole('tab', { name: 'Por aro' }).click()
    await selecionar(page.locator('#a-aro'), '17')
    await selecionar(page.locator('#a-medida'), '225/45')
    await page.getByRole('button', { name: 'Buscar pneus' }).click()

    await expect(page).toHaveURL('/c/225-45-r17')
  })

  test('o filtro fica na primeira dobra, ao lado da arte da categoria', async ({ page }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    const hero = page.locator('.ts-categoria__hero')
    await expect(hero).toBeVisible()
    await expect(hero.locator('.ts-categoria__filtro [data-filtro]')).toBeVisible()
  })
})
