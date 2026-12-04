import { describe, expect, test } from 'vitest'
import { escolhaParaGuardar, lerEscolha } from './consentimento'

// T-1702 · REQ-17-01

describe('consentimento', () => {
  test.each(['aceito', 'recusado'] as const)('a escolha "%s" vai e volta', (escolha) => {
    expect(lerEscolha(escolhaParaGuardar(escolha))).toBe(escolha)
  })

  test('o valor gravado não leva nada além da versão e da escolha', () => {
    expect(JSON.parse(escolhaParaGuardar('aceito'))).toEqual({ v: 2, medicao: true })
  })

  test.each([null, '', '1', 'x', 'null', '2', '{"v":1,"medicao":true}', '{"v":2,"medicao":"sim"}'])(
    '%s vale como ainda não decidido',
    (guardado) => {
      expect(lerEscolha(guardado)).toBeNull()
    },
  )
})
