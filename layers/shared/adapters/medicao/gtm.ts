// T-1706 · REQ-17-02 (ADR 0016): o único lugar que contata o Google Tag Manager. Só é chamado
// depois do aceite; sem um id válido (`NUXT_PUBLIC_GTM_ID`), nada é carregado.
import type { JanelaComDataLayer } from './data-layer'

const ID_DO_GTM = /^GTM-[A-Z0-9]+$/
const MARCA = 'data-gtm'

export function carregarGtm(id: string, janela: JanelaComDataLayer, documento: Document): boolean {
  if (!ID_DO_GTM.test(id)) return false
  if (documento.querySelector(`script[${MARCA}]`)) return true
  ;(janela.dataLayer ??= []).push({ 'gtm.start': Date.now(), event: 'gtm.js' })
  const script = documento.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtm.js?id=${id}`
  script.setAttribute(MARCA, '')
  documento.head.appendChild(script)
  return true
}
