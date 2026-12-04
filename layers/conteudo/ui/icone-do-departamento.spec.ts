import { describe, expect, test } from 'vitest'
import { iconeDoDepartamento } from './icone-do-departamento'

// T-1438 · REQ-14-08: UTV e OTR usam desenho próprio (o formato é conferido em `sprite.spec.ts`).
describe('iconeDoDepartamento', () => {
  test.each(['utv', 'otr'])('%s aponta para o desenho próprio do projeto', (nome) => {
    expect(iconeDoDepartamento(nome)).toBe(nome)
  })
})
