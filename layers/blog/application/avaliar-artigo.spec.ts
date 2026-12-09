import { describe, expect, test } from 'vitest'
import { criarAvaliacoesDoArtigoGatewayFalso } from './__falsos__/blog-falso'
import { avaliarArtigo, listarAvaliacoesDoArtigo } from './avaliar-artigo'

// T-1607 · REQ-16-05
const ABERTO_EM = Date.UTC(2026, 11, 8, 14, 30, 0)
const DEPOIS_DE_4S = ABERTO_EM + 4000
const dados = {
  nome: 'Marina',
  email: 'marina@exemplo.com',
  nota: 5,
  comentario: 'Bom.',
  renderizadoEm: ABERTO_EM,
}

describe('avaliarArtigo', () => {
  test('envio inválido não chega à porta', async () => {
    const gateway = criarAvaliacoesDoArtigoGatewayFalso()

    const resultado = await avaliarArtigo(
      gateway,
      'quando-trocar-o-pneu',
      { ...dados, nota: null },
      DEPOIS_DE_4S,
    )

    expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeValidacao' } })
    expect(gateway.chamadas).toEqual([])
  })

  test('envio válido chega normalizado e volta a confirmação', async () => {
    const gateway = criarAvaliacoesDoArtigoGatewayFalso()

    const resultado = await avaliarArtigo(gateway, 'quando-trocar-o-pneu', dados, DEPOIS_DE_4S)

    expect(resultado.ok).toBe(true)
    expect(gateway.chamadas[0]!.argumentos[1]).toEqual({
      nome: 'Marina',
      email: 'marina@exemplo.com',
      nota: 5,
      comentario: 'Bom.',
      website: '',
      renderizadoEm: '2026-12-08T14:30:00.000Z',
    })
  })

  test('comentário com link e envio apressado não chegam à porta', async () => {
    const gateway = criarAvaliacoesDoArtigoGatewayFalso()
    const slug = 'quando-trocar-o-pneu'

    const comLink = await avaliarArtigo(
      gateway,
      slug,
      { ...dados, comentario: 'veja www.exemplo.com' },
      DEPOIS_DE_4S,
    )
    const apressado = await avaliarArtigo(gateway, slug, dados, ABERTO_EM + 500)

    expect(comLink.ok).toBe(false)
    expect(apressado.ok).toBe(false)
    expect(gateway.chamadas).toEqual([])
  })

  test('slug inválido é artigo que não existe, no envio e na lista', async () => {
    const gateway = criarAvaliacoesDoArtigoGatewayFalso()

    expect((await avaliarArtigo(gateway, '../x', dados, DEPOIS_DE_4S)).ok).toBe(false)
    expect((await listarAvaliacoesDoArtigo(gateway, '../x', 1)).ok).toBe(false)
    expect((await listarAvaliacoesDoArtigo(gateway, 'ok', 0)).ok).toBe(false)
    expect(gateway.chamadas).toEqual([])
  })

  test('a lista pede a página à porta', async () => {
    const gateway = criarAvaliacoesDoArtigoGatewayFalso()

    expect((await listarAvaliacoesDoArtigo(gateway, 'ok', 2)).ok).toBe(true)
    expect(gateway.chamadas[0]!.argumentos[1]).toBe(2)
  })
})
