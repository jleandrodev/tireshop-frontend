import { describe, expect, test } from 'vitest'
import { COMENTARIO_MAXIMO, criarEnvioDeAvaliacao, NOME_MAXIMO } from './avaliacao-do-artigo'

// T-1605 · REQ-16-05
const validos = { nome: ' Marina ', email: ' Marina@Exemplo.com ', nota: 4, comentario: '  ' }

function campos(dados: Partial<Parameters<typeof criarEnvioDeAvaliacao>[0]>): string[] {
  const resultado = criarEnvioDeAvaliacao({ ...validos, ...dados })
  return resultado.ok ? [] : resultado.erro.campos.map((campo) => campo.campo)
}

describe('criarEnvioDeAvaliacao', () => {
  test('apara o nome, baixa o e-mail e transforma comentário em branco em null', () => {
    expect(criarEnvioDeAvaliacao(validos)).toEqual({
      ok: true,
      valor: { nome: 'Marina', email: 'marina@exemplo.com', nota: 4, comentario: null },
    })
  })

  test('devolve um erro por campo', () => {
    expect(campos({ nome: 'a', email: 'x', nota: null })).toEqual(['nome', 'email', 'nota'])
  })

  test.each([0, 6, 4.5, Number.NaN])('recusa a nota %s', (nota) => {
    expect(campos({ nota })).toEqual(['nota'])
  })

  test('limita o tamanho do nome e do comentário', () => {
    expect(
      campos({
        nome: 'a'.repeat(NOME_MAXIMO + 1),
        comentario: 'a'.repeat(COMENTARIO_MAXIMO + 1),
      }),
    ).toEqual(['nome', 'comentario'])
  })
})
