import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const ler = (caminho: string) => readFileSync(resolve(process.cwd(), caminho), 'utf8')
const existe = (url: string) => existsSync(resolve(process.cwd(), `public${url}`))

// T-1450 · REQ-14-19
describe('favicon', () => {
  const config = ler('nuxt.config.ts')

  it.each(['/favicon.ico', '/favicon.svg', '/apple-touch-icon.png', '/site.webmanifest'])(
    'declara %s em app.head e o arquivo existe',
    (url) => {
      expect(config).toContain(`href: '${url}'`)
      expect(existe(url)).toBe(true)
    },
  )

  it('o manifesto só aponta para ícones que existem', () => {
    const { icons } = JSON.parse(ler('public/site.webmanifest')) as { icons: { src: string }[] }

    expect(icons.length).toBeGreaterThan(0)
    for (const { src } of icons) expect(existe(src)).toBe(true)
  })
})
