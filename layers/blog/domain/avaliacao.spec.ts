import { describe, expect, test } from 'vitest'
import { COMENTARIO_MAXIMO, criarEnvioDeAvaliacao, NOME_MAXIMO } from './avaliacao-do-artigo'
import {
  MENSAGEM_COMENTARIO_COM_LINK,
  MENSAGEM_ENVIO_RAPIDO,
  TEMPO_MINIMO_DE_ENVIO_MS,
} from './bloqueio-de-links'

// T-1605 · REQ-16-05; T-1802 · REQ-18-05 (links bloqueados e tempo mínimo de envio)
const ABERTO_EM = Date.UTC(2026, 11, 8, 14, 30, 0)
const DEPOIS_DE_4S = ABERTO_EM + 4000
const validos = {
  nome: ' Marina ',
  email: ' Marina@Exemplo.com ',
  nota: 4,
  comentario: '  ',
  renderizadoEm: ABERTO_EM,
}

function campos(
  dados: Partial<Parameters<typeof criarEnvioDeAvaliacao>[0]>,
  agora = DEPOIS_DE_4S,
): string[] {
  const resultado = criarEnvioDeAvaliacao({ ...validos, ...dados }, agora)
  return resultado.ok ? [] : resultado.erro.campos.map((campo) => campo.campo)
}

describe('criarEnvioDeAvaliacao', () => {
  test('apara o nome, baixa o e-mail e transforma comentário em branco em null', () => {
    expect(criarEnvioDeAvaliacao(validos, DEPOIS_DE_4S)).toEqual({
      ok: true,
      valor: {
        nome: 'Marina',
        email: 'marina@exemplo.com',
        nota: 4,
        comentario: null,
        website: '',
        renderizadoEm: '2026-12-08T14:30:00.000Z',
      },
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

describe('criarEnvioDeAvaliacao: links e robôs (T-1802)', () => {
  test.each([
    'Veja http://exemplo.com',
    'Veja https://exemplo.com/oferta',
    'Acesse www.exemplo.com',
    'melhor preço em pneus-baratos.com',
    'confira loja.com.br agora',
    'chame em bit.ly/abc123',
  ])('recusa link no comentário: %s', (comentario) => {
    expect(campos({ comentario })).toEqual(['comentario'])
  })

  test('o erro do comentário com link traz a frase pronta', () => {
    const resultado = criarEnvioDeAvaliacao(
      { ...validos, comentario: 'veja www.exemplo.com' },
      DEPOIS_DE_4S,
    )

    expect(resultado).toMatchObject({
      ok: false,
      erro: { campos: [{ campo: 'comentario', mensagem: MENSAGEM_COMENTARIO_COM_LINK }] },
    })
  })

  test.each(['Visite www.exemplo.com', 'ofertas.com.br', 'https://x.example'])(
    'recusa link no nome: %s',
    (nome) => {
      expect(campos({ nome })).toEqual(['nome'])
    },
  )

  test.each([
    'Gostei muito.Recomendo para todos.',
    'Paguei R$ 1.200,00 no jogo de 4 pneus.',
    'Medida 205/55 R16, pneu 91V. Ótimo!',
    'Nota 4.5 de 5',
  ])('aceita texto com ponto que não é endereço: %s', (comentario) => {
    expect(campos({ comentario })).toEqual([])
  })

  test('o envio sai com o campo-isca vazio e a hora de abertura', () => {
    const resultado = criarEnvioDeAvaliacao(validos, DEPOIS_DE_4S)

    expect(resultado).toMatchObject({
      ok: true,
      valor: { website: '', renderizadoEm: '2026-12-08T14:30:00.000Z' },
    })
  })

  test('recusa o envio com menos de 3 segundos, no campo geral, com a frase pronta', () => {
    const resultado = criarEnvioDeAvaliacao(validos, ABERTO_EM + 2999)

    expect(resultado).toMatchObject({
      ok: false,
      erro: { campos: [{ campo: 'geral', mensagem: MENSAGEM_ENVIO_RAPIDO }] },
    })
    expect(campos({}, ABERTO_EM + TEMPO_MINIMO_DE_ENVIO_MS)).toEqual([])
  })

  test('o erro de campo vem antes da espera', () => {
    expect(campos({ nota: null }, ABERTO_EM + 100)).toEqual(['nota'])
  })
})
