// @vitest-environment happy-dom
import { beforeEach, describe, expect, test } from 'vitest'
import type { JanelaComDataLayer } from './data-layer'
import { carregarGtm } from './gtm'

// T-1706 · REQ-17-02

function documentoSemRede(): Document {
  return document.implementation.createHTMLDocument('')
}

describe('carregarGtm', () => {
  let janela: JanelaComDataLayer
  beforeEach(() => {
    janela = {}
  })

  test.each(['', 'G-4KJ4Y5LXRE', 'GTM-', 'GTM-abc"><x'])('com o id "%s" nada acontece', (id) => {
    const documento = documentoSemRede()

    expect(carregarGtm(id, janela, documento)).toBe(false)
    expect(documento.querySelector('script')).toBeNull()
    expect(janela.dataLayer).toBeUndefined()
  })

  test('com um id válido, insere o gtm.js uma vez só', () => {
    const documento = documentoSemRede()

    expect(carregarGtm('GTM-5ZZ95ZR', janela, documento)).toBe(true)
    expect(carregarGtm('GTM-5ZZ95ZR', janela, documento)).toBe(true)

    const scripts = documento.querySelectorAll('script')
    expect(scripts).toHaveLength(1)
    expect(scripts[0]!.src).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-5ZZ95ZR')
    expect(janela.dataLayer).toEqual([expect.objectContaining({ event: 'gtm.js' })])
  })
})
