import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { carregarImagensPreguicosas } from '../e2e/_invariantes'
import { compararImagens, type Retangulo } from './_comparar-imagens'
import { MASCARAS, toleranciaDe } from './_mascaras'
import { PAGINAS_VISUAIS, type PaginaVisual } from './_paginas'

// T-1310 · REQ-13-09: as páginas-modelo comparadas com as capturas do protótipo (tools/hifi/
// verify.py), nos dois tamanhos, página inteira. `pnpm test:visual`, fora do `pnpm test:e2e`.

async function capturar(page: Page, caminho: string, semEstilo = false) {
  // Aviso de cookies escondido (visitante que já aceitou), como fazia o `verify.py`.
  await page.addInitScript(() => localStorage.setItem('ts-cookies', '{"v":2,"medicao":false}'))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(caminho)
  await page.waitForLoadState('networkidle')
  await carregarImagensPreguicosas(page)
  await page.addStyleTag({
    content: `*, *::before, *::after { animation: none !important; transition: none !important; }
      #nuxt-devtools-container, nuxt-devtools-frame { display: none !important; }`,
  })
  if (semEstilo) {
    await page.evaluate(() =>
      document.querySelectorAll('style, link[rel="stylesheet"]').forEach((el) => el.remove()),
    )
  }
  await page.evaluate(() => document.fonts.ready)
  const mascaras: Retangulo[] = await page.evaluate(
    (seletores) =>
      seletores.flatMap((seletor) =>
        [...document.querySelectorAll(seletor)].map((el) => {
          const caixa = el.getBoundingClientRect()
          return {
            x: Math.floor(caixa.x + scrollX),
            y: Math.floor(caixa.y + scrollY),
            largura: Math.ceil(caixa.width),
            altura: Math.ceil(caixa.height),
          }
        }),
      ),
    MASCARAS.map((m) => m.seletor),
  )
  const imagem = await page.screenshot({ fullPage: true, animations: 'disabled' })
  return { imagem, mascaras }
}

async function comparar(page: Page, info: TestInfo, pagina: PaginaVisual, semEstilo = false) {
  const nome = `${pagina.captura}-${info.project.name}`
  const referencia = readFileSync(join(import.meta.dirname, 'referencia', `${nome}.png`))
  const { imagem, mascaras } = await capturar(page, pagina.caminho, semEstilo)
  const resultado = await compararImagens(page, referencia, imagem, mascaras)
  const limite = toleranciaDe(pagina.captura, info.project.name)
  info.annotations.push({
    type: 'diferença',
    description: `${nome} ${resultado.diferenca.toFixed(4)}`,
  })
  console.log(`diferença ${nome} ${resultado.diferenca.toFixed(4)} (limite ${limite})`)
  if (!semEstilo && resultado.diferenca > limite) {
    // Em arquivo, e não só no relatório: é o que o job Visual guarda como artefato.
    writeFileSync(info.outputPath(`${nome}-atual.png`), imagem)
    writeFileSync(info.outputPath(`${nome}-diferenca.png`), Buffer.from(resultado.mapa, 'base64'))
  }
  return { diferenca: resultado.diferenca, limite }
}

for (const pagina of PAGINAS_VISUAIS) {
  test(`${pagina.caminho} fica dentro da tolerância contra ${pagina.captura}`, async ({
    page,
  }, info) => {
    test.slow()
    const { diferenca, limite } = await comparar(page, info, pagina)
    expect(diferenca).toBeLessThanOrEqual(limite)
  })
}

for (const captura of ['loja-curitiba', 'home']) {
  test(`sem a folha de estilo, ${captura} é reprovada (a comparação enxerga diferença)`, async ({
    page,
  }, info) => {
    test.slow()
    const pagina = PAGINAS_VISUAIS.find((p) => p.captura === captura)!
    const { diferenca, limite } = await comparar(page, info, pagina, true)
    expect(diferenca).toBeGreaterThan(limite)
  })
}
