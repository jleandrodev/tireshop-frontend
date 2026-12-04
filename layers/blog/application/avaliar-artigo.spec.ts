import { describe, expect, test } from 'vitest'
import { criarAvaliacoesDoArtigoGatewayFalso } from './__falsos__/blog-falso'
import { avaliarArtigo, listarAvaliacoesDoArtigo } from './avaliar-artigo'

// T-1607 · REQ-16-05
const dados = { nome: 'Marina', email: 'marina@exemplo.com', nota: 5, comentario: 'Bom.' }

describe('avaliarArtigo', () => {
  test('envio inválido não chega à porta', async () => {
    const gateway = criarAvaliacoesDoArtigoGatewayFalso()

    const resultado = await avaliarArtigo(gateway, 'quando-trocar-o-pneu', { ...dados, nota: null })

    expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeValidacao' } })
    expect(gateway.chamadas).toEqual([])
  })

  test('envio válido chega normalizado e volta a confirmação', async () => {
    const gateway = criarAvaliacoesDoArtigoGatewayFalso()

    const resultado = await avaliarArtigo(gateway, 'quando-trocar-o-pneu', dados)

    expect(resultado.ok).toBe(true)
    expect(gateway.chamadas[0]!.argumentos[1]).toEqual({ ...dados })
  })

  test('slug inválido é artigo que não existe, no envio e na lista', async () => {
    const gateway = criarAvaliacoesDoArtigoGatewayFalso()

    expect((await avaliarArtigo(gateway, '../x', dados)).ok).toBe(false)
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
