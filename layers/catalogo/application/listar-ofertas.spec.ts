import { erroDeRede } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { umProdutoResumo } from '../domain/__fabricas__/produto'
import type { ListaDeProdutos } from '../domain/portas'
import { criarProdutoRepositoryFalso } from './__falsos__/produto-repository-falso'
import { criarListarOfertas } from './listar-ofertas'

// T-0902 · REQ-09-04: a vitrine "Ofertas da semana" (`produtos-vitrine-ofertas.json`: 8 itens, o
// primeiro o 3084).

const CODIGOS = ['3084', '4589', '3016', '2648', '4368', '2715', '4360', '2786']

function umaVitrine(codigos: readonly string[] = CODIGOS): ListaDeProdutos {
  return {
    itens: codigos.map((id) => umProdutoResumo({ id })),
    paginacao: { pagina: 1, porPagina: 8, total: codigos.length, totalPaginas: 1 },
    facetas: [],
    ordenacoes: [{ valor: 'mais_vendidos', rotulo: 'Mais vendidos' }],
  }
}

describe('listarOfertas', () => {
  test('pede à porta a vitrine "ofertas", com 8 por página, sem categoria e sem facetas', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaVitrine())

    await criarListarOfertas(repositorio)()

    expect(repositorio.chamadas).toHaveLength(1)
    const criterio = repositorio.chamadas[0]!
    expect(criterio.vitrine).toBe('ofertas')
    expect(criterio.porPagina).toBe(8)
    expect(criterio.categoria).toBeUndefined()
    expect(criterio.facetas.size).toBe(0)
  })

  test('devolve os 8 ProdutoResumo na ordem recebida (o primeiro é o 3084)', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaVitrine())

    const resultado = await criarListarOfertas(repositorio)()

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.map((produto) => produto.id)).toEqual(CODIGOS)
  })

  test('nunca devolve mais de 8, mesmo que a porta mande 12', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaVitrine([...CODIGOS, '1', '2', '3', '4']))

    const resultado = await criarListarOfertas(repositorio)()

    expect(resultado.ok && resultado.valor).toHaveLength(8)
  })

  test('lista vazia é sucesso', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarSucesso(umaVitrine([]))

    const resultado = await criarListarOfertas(repositorio)()

    expect(resultado).toEqual({ ok: true, valor: [] })
  })

  test('erro da porta sai como Result de falha', async () => {
    const repositorio = criarProdutoRepositoryFalso()
    repositorio.programarFalha(erroDeRede('a API respondeu 500'))

    const resultado = await criarListarOfertas(repositorio)()

    expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeRede' } })
  })
})
