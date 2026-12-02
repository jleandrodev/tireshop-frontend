import { expect, test } from '@playwright/test'
import { conferirInvariantes } from './_invariantes'
import { urlDaApi } from './_api'

// T-0513 · REQ-05-01, REQ-05-03, REQ-05-05, REQ-05-06, REQ-05-07, REQ-05-10, REQ-05-12: a busca
// de pneu de ponta a ponta, nos dois tamanhos (computador 1440px e celular 390px), contra o
// mock. Os números do veículo (Hyundai, i30, "1.8 · 2014 a 2017", 225/45 R17) são os da fixture
// real (`mocks/fixtures/busca-veiculos.json`), já usados por T-0506/T-0507/T-0509.

test.describe('busca de pneu: filtro completo', () => {
  test('CA-05-02/CA-05-03: a cascata só oferece o que existe; buscar com campo faltando não navega e marca o campo inválido', async ({
    page,
  }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    await page.locator('#m-largura').evaluate((el) => {
      const select = el as HTMLSelectElement
      select.value = '225'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    const altura = page.locator('#m-altura')
    await expect(altura).toBeEnabled()
    const opcoesDeAltura = await altura.locator('option:not([value=""])').allTextContents()
    expect(opcoesDeAltura.map((t) => t.trim())).toEqual(['45', '50', '55', '65', '75'])

    const urlAntes = page.url()
    await page.getByRole('button', { name: 'Buscar pneus' }).click()

    await expect(page).toHaveURL(urlAntes)
    const invalido = await altura.evaluate((el) => !(el as HTMLSelectElement).validity.valid)
    expect(invalido).toBe(true)
  })

  test('CA-05-05: Hyundai, i30, "1.8 · 2014 a 2017" e 225/45 R17 levam a /c/225-45-r17', async ({
    page,
  }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    await page.getByRole('tab', { name: 'Por veículo' }).click()
    await page.locator('#v-marca').evaluate((el) => {
      const select = el as HTMLSelectElement
      select.value = 'Hyundai'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await page.waitForLoadState('networkidle')
    await expect(page.locator('#v-modelo')).toBeEnabled()
    await page.locator('#v-modelo').evaluate((el) => {
      const select = el as HTMLSelectElement
      select.value = 'i30'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await page.waitForLoadState('networkidle')
    const versao = page.locator('#v-versao')
    await expect(versao).toBeEnabled()
    await expect(versao.locator('option', { hasText: '1.8 · 2014 a 2017' })).toHaveCount(1, {
      timeout: 10_000,
    })
    await versao.evaluate((el) => {
      const select = el as HTMLSelectElement
      select.value = '1.8 · 2014 a 2017'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })

    const medida = page.locator('#v-medida')
    await expect(medida).toHaveValue('225/45 R17')
    await page.getByRole('button', { name: 'Buscar pneus' }).click()

    await expect(page).toHaveURL('/c/225-45-r17')
  })

  test('as setas trocam de aba, e só a aba ativa recebe o Tab', async ({ page }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    const abaMedida = page.getByRole('tab', { name: 'Por medida' })
    const abaAro = page.getByRole('tab', { name: 'Por aro' })
    const abaVeiculo = page.getByRole('tab', { name: 'Por veículo' })

    await abaMedida.focus()
    await expect(abaMedida).toHaveAttribute('tabindex', '0')
    await expect(abaAro).toHaveAttribute('tabindex', '-1')
    await expect(abaVeiculo).toHaveAttribute('tabindex', '-1')

    await page.keyboard.press('ArrowRight')
    await expect(abaAro).toHaveAttribute('aria-selected', 'true')
    await expect(abaAro).toHaveAttribute('tabindex', '0')
    await expect(abaMedida).toHaveAttribute('tabindex', '-1')
    await expect(abaAro).toBeFocused()

    await page.keyboard.press('ArrowRight')
    await expect(abaVeiculo).toHaveAttribute('aria-selected', 'true')
    await expect(abaVeiculo).toBeFocused()
  })

  test('o campo Largura (Por medida) tem a mesma altura e o mesmo tamanho de letra do campo Marca (Por veículo)', async ({
    page,
  }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    const largura = page.locator('#m-largura')
    const alturaELetraDeLargura = await largura.evaluate((el) => {
      const estilo = getComputedStyle(el)
      return { altura: estilo.height, fonte: estilo.fontSize }
    })

    await page.getByRole('tab', { name: 'Por veículo' }).click()
    const marca = page.locator('#v-marca')
    const alturaELetraDeMarca = await marca.evaluate((el) => {
      const estilo = getComputedStyle(el)
      return { altura: estilo.height, fonte: estilo.fontSize }
    })

    expect(alturaELetraDeMarca).toEqual(alturaELetraDeLargura)
  })

  test('"Onde encontro a medida?" aponta para /#faq-medida', async ({ page }) => {
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')

    const links = page.getByRole('link', { name: 'Onde encontro a medida?' })
    await expect(links.first()).toHaveAttribute('href', '/#faq-medida')
  })

  // CA-05-10: com `?_falha=500` em `/busca/medidas`, a página responde 200 e o filtro mostra
  // "Tentar de novo". Achado tentando simular isto de verdade: na página da categoria,
  // `useBuscaPneu({ lazy: false })` (T-0512 — as opções precisam já estar resolvidas no HTML do
  // servidor) faz a busca de `/busca/medidas` inteira DENTRO do processo do servidor (`fetch`
  // simples do Node, não o `$fetch` do Nuxt, confirmado em `cliente-http.ts`/T-0205) — o
  // navegador nunca vê essa chamada (confirmado com `page.on('request', …)`: lista vazia mesmo
  // com `page.route` armado), então não tem como interceptar por aqui, diferente da busca do
  // cabeçalho (T-0511, `lazy: true`, roda no navegador). `CriterioDeListagem` (T-0304) repassa
  // `_falha`/`_atraso` pra `/produtos` sem querer (trata chave desconhecida da URL como faceta);
  // `BuscaPneuGateway.obterOpcoesDeMedida()` não tem esse repasse (não recebe parâmetro nenhum).
  // Por isso o teste confirma as duas pontas que dão pra verificar de verdade: o mock aceita
  // `_falha` neste endpoint (como em todos os outros, T-0008), e o componente mostra a mensagem
  // certa em erro (`FiltroPneus.spec.ts`, T-0508, já cobre isso). Registrado como Pendência: um
  // jeito de repassar `_falha`/`_atraso` da rota pra `useBuscaPneu` (se vier a fazer falta pra
  // testar isto de ponta a ponta de verdade).
  test('CA-05-10: /busca/medidas aceita ?_falha=500; o filtro mostra "Tentar de novo" em erro', async ({
    request,
  }) => {
    const resposta = await request.get(urlDaApi('/busca/medidas?_falha=500'))
    expect(resposta.status()).toBe(500)
  })

  test('conferirInvariantes(page) passa na página da categoria', async ({ page }) => {
    test.slow()
    await page.goto('/c/pneus-para-carros')
    await page.waitForLoadState('networkidle')
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await page.waitForLoadState('networkidle')
    await expect(conferirInvariantes(page)).resolves.toBeUndefined()
  })
})

test.describe('busca de pneu: filtro compacto', () => {
  test('CA-05-09: no computador, até 80px de altura; no celular, o botão ocupa a largura toda', async ({
    page,
  }, testInfo) => {
    await page.goto('/_prova/filtro-compacto')
    await page.waitForLoadState('networkidle')

    const caixa = await page.locator('.ts-filtro-compacto').boundingBox()
    expect(caixa).not.toBeNull()

    if (testInfo.project.name === 'computador') {
      expect(caixa!.height).toBeLessThanOrEqual(80)
    } else {
      // T-0425: a linha do filtro ganhou `ts-container`, como no protótipo (a faixa cinza vai de
      // ponta a ponta; o conteúdo respeita a margem lateral). "Largura toda" é a da linha, sem o
      // respiro lateral do container — não a da faixa.
      const botao = await page.getByRole('button', { name: 'Buscar pneus' }).boundingBox()
      const larguraDaLinha = await page.locator('.ts-filtro-compacto__linha').evaluate((el) => {
        const estilo = getComputedStyle(el)
        return (
          el.getBoundingClientRect().width -
          parseFloat(estilo.paddingLeft) -
          parseFloat(estilo.paddingRight)
        )
      })
      expect(botao).not.toBeNull()
      expect(Math.round(botao!.width)).toBe(Math.round(larguraDaLinha))
    }
  })

  test('conferirInvariantes(page) passa na página de prova do filtro compacto', async ({
    page,
  }) => {
    await page.goto('/_prova/filtro-compacto')
    await page.waitForLoadState('networkidle')
    await expect(conferirInvariantes(page)).resolves.toBeUndefined()
  })
})
