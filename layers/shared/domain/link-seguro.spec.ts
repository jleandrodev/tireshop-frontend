import { describe, expect, test } from 'vitest'
import { semEsquemaPerigoso } from './link-seguro'

describe('semEsquemaPerigoso', () => {
  test.each([
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    '  javascript:alert(1)',
    'java\tscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
  ])('esvazia %j', (href) => {
    expect(semEsquemaPerigoso(href)).toBe('')
  })

  test.each([
    '/pneus',
    '/#ofertas',
    '#faq',
    'https://wa.me/5547999999999',
    'http://exemplo.com',
    'mailto:a@b.com',
    'tel:+5547999999999',
  ])('mantém %j', (href) => {
    expect(semEsquemaPerigoso(href)).toBe(href)
  })
})
