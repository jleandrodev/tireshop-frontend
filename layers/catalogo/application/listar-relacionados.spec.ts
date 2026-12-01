import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { umProdutoResumo } from '../domain/__fabricas__/produto'
import { criarProdutoRepositoryFalso } from './__falsos__/produto-repository-falso'
import { criarListarRelacionados } from './listar-relacionados'

// T-0404 · REQ-04-17: "Veja também" — até 4, nunca o próprio produto, na ordem recebida.

function resumos(...ids: string[]) {
  return ids.map((id) => umProdutoResumo({ id }))
}

describe('listarRelacionados', () => {
  test('devolve os relacionados do "3084" na ordem recebida', async () => {
    const produtos = criarProdutoRepositoryFalso()
    produtos.programarRelacionados(resumos('2715', '2716', '3817', '3162'))

    const resultado = await criarListarRelacionados(produtos)('3084')

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.map((p) => p.id)).toEqual(['2715', '2716', '3817', '3162'])
    expect(produtos.chamadasDeRelacionados).toEqual(['3084'])
  })

  test('nunca devolve mais de 4, mesmo que a porta mande 6', async () => {
    const produtos = criarProdutoRepositoryFalso()
    produtos.programarRelacionados(resumos('1', '2', '3', '4', '5', '6'))

    const resultado = await criarListarRelacionados(produtos)('3084')

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.map((p) => p.id)).toEqual(['1', '2', '3', '4'])
  })

  test('nunca devolve o próprio produto', async () => {
    const produtos = criarProdutoRepositoryFalso()
    produtos.programarRelacionados(resumos('2715', '3084', '2716', '3817', '3162'))

    const resultado = await criarListarRelacionados(produtos)('3084')

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.map((p) => p.id)).toEqual(['2715', '2716', '3817', '3162'])
  })

  test('lista vazia é sucesso', async () => {
    const produtos = criarProdutoRepositoryFalso()

    const resultado = await criarListarRelacionados(produtos)('3084')

    expect(resultado).toEqual({ ok: true, valor: [] })
  })

  test('erro da porta sai como Result de falha', async () => {
    const produtos = criarProdutoRepositoryFalso()
    produtos.programarFalhaDeRelacionados(erroDeRede('tempo esgotado'))

    const resultado = await criarListarRelacionados(produtos)('3084')

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })
})
