import { describe, expect, test } from 'vitest'
import { interpretarMedida } from './interpretar-medida'
import { Medida } from './medida'

// T-0502 · REQ-05-11 (docs/domain/catalogo.md): lê a medida digitada no cabeçalho — qualquer
// jeito razoável de escrever 225/45R17 (barra, espaço, hífen, nada, "ZR", maiúscula/minúscula).

function umaMedida(largura: number, altura: number, aro: string): Medida {
  const resultado = Medida.de({ largura, altura, aro })
  if (!resultado.ok) throw new Error('medida de prova inválida')
  return resultado.valor
}

describe('interpretarMedida', () => {
  test('"225/45R17" vira a Medida 225/45 R17', () => {
    const resultado = interpretarMedida('225/45R17')

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.igual(umaMedida(225, 45, '17'))).toBe(true)
  })

  test.each(['225/45 r17', '225 45 17', '225-45-17', '2254517'])(
    '"%s" vira a mesma medida 225/45 R17',
    (texto) => {
      const resultado = interpretarMedida(texto)

      if (!resultado.ok) throw new Error('esperava sucesso')
      expect(resultado.valor.igual(umaMedida(225, 45, '17'))).toBe(true)
    },
  )

  test('" 225/45ZR17 " (com espaços e "ZR") vira a mesma medida', () => {
    const resultado = interpretarMedida(' 225/45ZR17 ')

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.igual(umaMedida(225, 45, '17'))).toBe(true)
  })

  test.each(['235/75R17,5', '235/75 R17.5'])('"%s" vira a medida com aro 17,5', (texto) => {
    const resultado = interpretarMedida(texto)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.igual(umaMedida(235, 75, '17,5'))).toBe(true)
  })

  test.each(['pneu barato', '225/45', ''])('"%s" devolve MedidaInvalida', (texto) => {
    const resultado = interpretarMedida(texto)

    expect(resultado.ok).toBe(false)
  })

  test('a falha leva a mensagem "Digite a medida como está no pneu, por exemplo 225/45R17."', () => {
    const resultado = interpretarMedida('pneu barato')

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.motivo).toBe('Digite a medida como está no pneu, por exemplo 225/45R17.')
  })
})
