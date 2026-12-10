import { erroDeRede } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { umProdutoResumo } from '../domain/__fabricas__/produto'
import type { ListaDeProdutos } from '../domain/portas'
import { criarProdutoRepositoryFalso } from './__falsos__/produto-repository-falso'
import { criarListarVitrineDaCategoria } from './listar-vitrine-da-categoria'

// T-2107 · REQ-21-07: a vitrine de uma landing page, pela categoria do bloco.

function umaLista(quantos: number): ListaDeProdutos {
  return {
    itens: Array.from({ length: quantos }, (_, i) => umProdutoResumo({ id: String(3000 + i) })),
    paginacao: { pagina: 1, porPagina: 8, total: quantos, totalPaginas: 1 },
    facetas: [],
    ordenacoes: [],
  }
}

describe('listarVitrineDaCategoria', () => {
  test('pede à porta a categoria do bloco, 8 por página, página 1, sem facetas', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista(8))

    await criarListarVitrineDaCategoria(repositorio)('carros-aro-17')

    const criterio = repositorio.chamadas[0]!
    expect(criterio.categoria).toBe('carros-aro-17')
    expect(criterio.porPagina).toBe(8)
    expect(criterio.pagina).toBe(1)
    expect(criterio.facetas.size).toBe(0)
    expect(criterio.vitrine).toBeUndefined()
  })

  test('nunca devolve mais de 8, na ordem recebida', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaLista(12))

    const resultado = await criarListarVitrineDaCategoria(repositorio)('carros-aro-17')

    expect(resultado.ok && resultado.valor.map((p) => p.id)).toEqual(
      Array.from({ length: 8 }, (_, i) => String(3000 + i)),
    )
  })

  test('erro da porta sai como Result de falha', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarFalha(erroDeRede('500'))

    expect(await criarListarVitrineDaCategoria(repositorio)('x')).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeRede' },
    })
  })
})
