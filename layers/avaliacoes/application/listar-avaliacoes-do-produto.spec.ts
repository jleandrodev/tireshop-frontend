import { describe, expect, test } from 'vitest'
import { erroDeContrato } from '#layers/shared'
import { restantes, temMais } from '../domain/fatia-de-avaliacoes'
import { criarAvaliacoesGatewayFalso } from './__falsos__/avaliacoes-gateway-falso'
import { listarAvaliacoesDoProduto } from './listar-avaliacoes-do-produto'

// T-0704 · REQ-07-04, REQ-07-05: a lista "Todas as avaliações", de 5 em 5 a partir da 7ª.

describe('listarAvaliacoesDoProduto', () => {
  test('a página 1 do produto "3084" devolve 5 avaliações (a 7ª à 11ª) e o total 31', async () => {
    const gateway = criarAvaliacoesGatewayFalso()

    const resultado = await listarAvaliacoesDoProduto(gateway, '3084', 1)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.itens).toHaveLength(5)
    expect(resultado.valor.itens[0]?.id).toBe('3084-7')
    expect(resultado.valor.total).toBe(31)
    expect(gateway.chamadas).toEqual([{ metodo: 'doProduto', produtoId: '3084', pagina: 1 }])
  })

  test('com a página 1 na tela restam 20, e há mais; com as 5 páginas, restam 0', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    const primeira = await listarAvaliacoesDoProduto(gateway, '3084', 1)
    if (!primeira.ok) throw new Error('esperava sucesso')

    const quantas = restantes(primeira.valor.total, primeira.valor.itens.length)

    expect(quantas).toBe(20)
    expect(temMais(quantas)).toBe(true)
    expect(restantes(31, 25)).toBe(0)
    expect(temMais(restantes(31, 25))).toBe(false)
  })

  test.each([0, -1, 1.5])('página %s é recusada sem chamar a porta', async (pagina) => {
    const gateway = criarAvaliacoesGatewayFalso()

    const resultado = await listarAvaliacoesDoProduto(gateway, '3084', pagina)

    expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeValidacao' } })
    expect(gateway.chamadas).toEqual([])
  })

  test('código de produto vazio é recusado sem chamar a porta', async () => {
    const gateway = criarAvaliacoesGatewayFalso()

    const resultado = await listarAvaliacoesDoProduto(gateway, '', 1)

    expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeValidacao' } })
    expect(gateway.chamadas).toEqual([])
  })

  test('página além da última devolve lista vazia, com sucesso', async () => {
    const resultado = await listarAvaliacoesDoProduto(criarAvaliacoesGatewayFalso(), '3084', 6)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.itens).toEqual([])
    expect(resultado.valor.total).toBe(31)
  })

  test('erro da porta sai como Result de falha', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    const erro = erroDeContrato('GET /produtos/3084/avaliacoes', 'itens.0.nota', 'fora do contrato')
    gateway.programarFalha('doProduto', erro)

    const resultado = await listarAvaliacoesDoProduto(gateway, '3084', 1)

    expect(resultado).toEqual({ ok: false, erro })
  })
})
