import { expect, type Page } from '@playwright/test'

// T-1307 · REQ-13-06 (RNF-02): ajudantes da auditoria de teclado. Nenhum passo usa o mouse.

type DescricaoDoFoco = { visivel: boolean; coberto: string | null; html: string }

/** O elemento com foco tem contorno visível (o `outline` dele ou de um ancestor próximo — o card
 *  inteiro ganha o contorno quando o link do nome tem foco, e o campo de busca, pelo
 *  `:focus-within`) e não está escondido atrás de uma barra fixa. No CSS do protótipo nenhum
 *  elemento tem `outline` fora do foco, então o contorno presente é o do foco. */
export async function focoVisivel(page: Page): Promise<void> {
  const foco = await page.evaluate((): DescricaoDoFoco => {
    const el = document.activeElement as HTMLElement | null
    if (!el || el === document.body) return { visivel: false, coberto: null, html: '(nenhum)' }

    let visivel = false
    let atual: HTMLElement | null = el
    for (let nivel = 0; atual && nivel < 4; nivel++, atual = atual.parentElement) {
      const estilo = getComputedStyle(atual)
      if (estilo.outlineStyle !== 'none' && parseFloat(estilo.outlineWidth) > 0) visivel = true
    }

    const caixa = el.getBoundingClientRect()
    const x = Math.min(Math.max(caixa.left + caixa.width / 2, 0), innerWidth - 1)
    const y = Math.min(Math.max(caixa.top + Math.min(caixa.height / 2, 20), 0), innerHeight - 1)
    const acima = document.elementFromPoint(x, y)
    let coberto: string | null = null
    if (acima && !el.contains(acima) && !acima.contains(el)) {
      for (let no: Element | null = acima; no; no = no.parentElement) {
        const posicao = getComputedStyle(no).position
        if ((posicao === 'fixed' || posicao === 'sticky') && !no.contains(el)) {
          coberto = no.outerHTML.slice(0, 100)
          break
        }
      }
    }
    return { visivel, coberto, html: el.outerHTML.slice(0, 120) }
  })

  expect(foco.visivel, `foco sem contorno visível: ${foco.html}`).toBe(true)
  expect(foco.coberto, `foco escondido atrás de barra fixa: ${foco.html}`).toBeNull()
}

/** Aperta Tab (ou Shift+Tab) até o foco cair num elemento que casa com o seletor. Confere o foco
 *  visível no destino. */
export async function tabAte(
  page: Page,
  seletor: string,
  opcoes: { voltando?: boolean; maximo?: number } = {},
): Promise<void> {
  const tecla = opcoes.voltando ? 'Shift+Tab' : 'Tab'
  for (let i = 0; i < (opcoes.maximo ?? 250); i++) {
    await page.keyboard.press(tecla)
    const casou = await page.evaluate((s) => document.activeElement?.matches(s) ?? false, seletor)
    if (casou) {
      await focoVisivel(page)
      return
    }
  }
  throw new Error(`o Tab não chegou a "${seletor}"`)
}

export async function focoEm(page: Page, seletor: string): Promise<boolean> {
  return page.evaluate((s) => document.activeElement?.matches(s) ?? false, seletor)
}

export async function focoDentroDe(page: Page, seletor: string): Promise<boolean> {
  return page.evaluate((s) => Boolean(document.activeElement?.closest(s)), seletor)
}
