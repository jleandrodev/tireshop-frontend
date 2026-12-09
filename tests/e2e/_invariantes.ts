import AxeBuilder from '@axe-core/playwright'
import type { Locator, Page } from '@playwright/test'

// T-0010 · REQ-00-09: os invariantes comuns a toda página (docs/testing.md, "Invariantes de
// página"), herdados de tools/hifi/verify.py. Cada módulo acrescenta os invariantes do próprio
// tipo de página por cima deste; aqui só o que vale para qualquer uma.
export async function conferirInvariantes(page: Page): Promise<void> {
  await conferirTitulos(page)
  await conferirImagens(page)
  await conferirSemRolagemHorizontal(page)
  await conferirAlvosDeToque(page)
  await conferirAncoras(page)
  await conferirIframes(page)
  await conferirContraste(page)
}

const TRILHOS =
  '.ts-banner__trilho, ol.ts-lojas, .ts-marcas, .ts-depoimentos .ts-carrossel__trilho, ul.ts-blog'

/** T-0915: rola a página aos poucos e cada trilho de carrossel até o fim e de volta, para as
 *  imagens `lazy` (abaixo da dobra ou fora da tela na horizontal) carregarem antes de
 *  `conferirInvariantes` conferir as imagens. Necessário em página com conteúdo de verdade abaixo
 *  da dobra, como a Home desde o módulo 09. */
export async function carregarImagensPreguicosas(page: Page): Promise<void> {
  // T-1431: o mapa `lazy` entra na rolagem. A falha de nome (playwright.config) deixa o quadro numa
  // página de erro que às vezes nunca conclui, e a rede não fica ociosa: aqui ele recebe um vazio.
  await page.route('https://www.google.com/maps**', (rota) =>
    rota.fulfill({ contentType: 'text/html', body: '<!doctype html><title>mapa</title>' }),
  )
  const altura = await page.evaluate(() => document.body.scrollHeight)
  const passo = await page.evaluate(() => window.innerHeight)
  for (let y = 0; y <= altura; y += passo) {
    await page.evaluate((alvo) => window.scrollTo(0, alvo), y)
    await page.waitForTimeout(50)
  }
  for (const trilho of await page.locator(TRILHOS).all()) {
    await trilho.scrollIntoViewIfNeeded()
    await trilho.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: 'instant' }))
    await page.waitForTimeout(150)
    await trilho.evaluate((el) => el.scrollTo({ left: 0, behavior: 'instant' }))
  }
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => window.scrollTo(0, 0))
}

async function conferirTitulos(page: Page): Promise<void> {
  const h1 = await page.locator('h1').count()
  if (h1 !== 1) {
    throw new Error(`esperava um único h1, achei ${h1}`)
  }

  const niveis = await page
    .locator('h1, h2, h3, h4, h5, h6')
    .evaluateAll((elementos) => elementos.map((el) => Number(el.tagName.slice(1))))
  for (let i = 1; i < niveis.length; i++) {
    if (niveis[i]! - niveis[i - 1]! > 1) {
      throw new Error(`pulo de nível de título: h${niveis[i - 1]} para h${niveis[i]}`)
    }
  }
}

// T-1308: imagem `lazy` ainda não pedida (o rodapé, longe da primeira dobra) é trazida à tela
// antes de ser dada como quebrada; a que falhar de verdade continua reprovando.
async function pedirImagemPreguicosa(imagem: Locator): Promise<boolean> {
  await imagem.scrollIntoViewIfNeeded()
  return imagem.evaluate(async (el) => {
    const img = el as HTMLImageElement
    await img.decode().catch(() => {})
    return img.complete && img.naturalWidth > 0
  })
}

async function conferirImagens(page: Page): Promise<void> {
  const inicio = await page.evaluate(() => window.scrollY)
  let rolou = false
  const imagens = await page.locator('img').all()
  for (const imagem of imagens) {
    const [alt, largura, altura, carregou] = await Promise.all([
      imagem.getAttribute('alt'),
      imagem.getAttribute('width'),
      imagem.getAttribute('height'),
      // T-0915: imagem sem caixa nenhuma (dentro de algo com `display: none`, como o 7º e o 8º
      // card das ofertas da Home no celular) não é pedida pelo navegador quando é `lazy` — não
      // está quebrada, só não aparece. alt e dimensões continuam conferidos.
      imagem.evaluate(
        (el) =>
          el.getClientRects().length === 0 ||
          ((el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0),
      ),
    ])
    if (alt === null) throw new Error('imagem sem alt')
    if (largura === null || altura === null) throw new Error('imagem sem width/height (dimensões)')
    let ok = carregou
    if (!ok && (await imagem.getAttribute('loading')) === 'lazy') {
      rolou = true
      ok = await pedirImagemPreguicosa(imagem)
    }
    if (!ok) {
      throw new Error(`imagem quebrada (não carregou): ${await imagem.getAttribute('src')}`)
    }
  }
  if (rolou) await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), inicio)
}

async function conferirSemRolagemHorizontal(page: Page): Promise<void> {
  const temRolagem = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  )
  if (temRolagem) {
    throw new Error('rolagem horizontal na página')
  }
}

const ALVO_MINIMO_PX = 44

// Exceções nomeadas: nenhuma sem seletor e motivo (mesmo padrão de scripts/lint-marca.ts).
// `.ts-carrossel__ponto` é 24px de propósito (T-0111): navegação redundante, as setas (44px)
// já cobrem o alvo mínimo. `.ts-mega__aros a` (30px) e `.ts-mega__grupo a` (36px, "Ajuda para
// escolher"/"Também vendemos") são de propósito (T-0219, CA-02-03: "pelo menos 24 px") —
// computador, mouse, painel com dezenas de aros por departamento; 44px inflaria o painel sem
// ajudar quem usa teclado ou toque (o painel nem abre no celular, que tem a gaveta).
// `.ts-filtros__opcao input` é a caixinha de 20px do protótipo (T-0316): o alvo de toque de
// verdade é o `<label class="ts-filtros__opcao">` que a envolve (`min-height: var(--ts-tap)`,
// clique em qualquer parte do `<label>` marca o checkbox — comportamento nativo do HTML), não o
// `<input>` isolado, que é o que este checador mede. `.ts-cep__opcoes input` (T-0422): mesmo caso,
// o rádio de 20px do "Onde receber" fica dentro de um `<label>` com `min-height: var(--ts-tap)`.
// `.ts-comparar__dif input` (T-0815): mesmo caso, a caixa de 20px do "Só as diferenças" do
// Comparar, dentro do `<label class="ts-comparar__dif">` com `min-height: var(--ts-tap)`.
// `.ts-loja__tel` (T-0915): o telefone do cartão de loja (Home) é link de texto em `inline-block`
// (o `componentes.css` do protótipo), não um botão — o `verify.py` do protótipo só mede botões,
// campos, abas e `.ts-btn`, e a WCAG 2.5.8 isenta o alvo com espaço livre em volta (o botão "Ver a
// loja", de 44 px, é o alvo principal do cartão). Mudar a altura dele mudaria o cartão validado.
// `.ts-sobre-loja__fone` (T-1215): o mesmo caso de `.ts-loja__tel`, no cartão de loja do Sobre
// nós (T-1107), que só passou a ter lojas quando o módulo 12 ligou `GET /lojas`: telefone em texto
// grande, o botão "Conheça a loja" (44 px) é o alvo principal; mudar a altura mudaria o cartão.
// `.ts-banner__ponto` (T-0915): o mesmo caso de `.ts-carrossel__ponto`, nos pontos do banner da
// Home (spec 09, seção 6: "pontos com alvo de 24 px, setas com 44 px").
// `.ts-blog-isca input` (T-1805): o campo-isca do formulário de avaliação não é alvo de ninguém:
// fica a 10000 px fora da tela, com `aria-hidden` e `tabindex="-1"`; só um robô o preenche.
const EXCECOES_ALVO_PEQUENO = [
  '.ts-blog-isca input',
  '.ts-carrossel__ponto',
  '.ts-banner__ponto',
  '.ts-loja__tel',
  '.ts-sobre-loja__fone',
  '.ts-mega__aros a',
  '.ts-mega__grupo a',
  '.ts-filtros__opcao input',
  '.ts-cep__opcoes input',
  '.ts-comparar__dif input',
]

export async function conferirAlvosDeToque(page: Page): Promise<void> {
  const alvos = await page
    .locator('a, button, input, select, textarea, summary, [role="button"]')
    .all()
  for (const alvo of alvos) {
    if (!(await alvo.isVisible())) continue

    // Link de texto corrido (`display: inline`, o padrão do navegador pra <a> sem CSS de
    // tamanho) é o que o WCAG 2.5.8 já isenta do alvo mínimo — ex.: Migalhas, `.ts-link` no meio
    // de um parágrafo. Um controle estilizado como botão nunca é `inline`.
    const ehLinkDeTexto = await alvo.evaluate((el) => getComputedStyle(el).display === 'inline')
    if (ehLinkDeTexto) continue

    const excetuado = await alvo.evaluate(
      (el, seletores) => seletores.some((seletor) => el.matches(seletor)),
      EXCECOES_ALVO_PEQUENO,
    )
    if (excetuado) continue

    const caixa = await alvo.boundingBox()
    if (!caixa) continue
    const menorLado = Math.min(caixa.width, caixa.height)
    if (menorLado < ALVO_MINIMO_PX) {
      const qual = await alvo.evaluate((el) => el.outerHTML.slice(0, 120))
      throw new Error(
        `alvo de toque menor que ${ALVO_MINIMO_PX}px (${Math.round(menorLado)}px): ${qual}`,
      )
    }
  }
}

async function conferirAncoras(page: Page): Promise<void> {
  const ancoras = await page.locator('a[href^="#"]').all()
  for (const ancora of ancoras) {
    const href = (await ancora.getAttribute('href')) ?? ''
    const id = href.slice(1)
    const existe =
      id &&
      (await page.evaluate((idProcurado) => Boolean(document.getElementById(idProcurado)), id))
    if (!existe) {
      throw new Error(`âncora sem destino: ${href}`)
    }
  }
}

async function conferirIframes(page: Page): Promise<void> {
  const iframes = await page.locator('iframe').all()
  for (const iframe of iframes) {
    const title = await iframe.getAttribute('title')
    if (!title) {
      throw new Error('iframe sem title')
    }
  }
}

async function conferirContraste(page: Page): Promise<void> {
  const resultado = await new AxeBuilder({ page }).withTags(['wcag2aa']).analyze()
  const contraste = resultado.violations.filter((v) => v.id === 'color-contrast')
  if (contraste.length > 0) {
    throw new Error(`contraste insuficiente: ${contraste.map((v) => v.description).join('; ')}`)
  }
}
