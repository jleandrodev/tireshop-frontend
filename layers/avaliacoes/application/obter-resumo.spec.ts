import { describe, expect, test } from 'vitest'
import { erroDeRede } from '#layers/shared'
import { umaAvaliacao, umResumo } from '../domain/__fabricas__/avaliacao'
import { ResumoAvaliacoes } from '../domain/resumo-avaliacoes'
import { criarAvaliacoesGatewayFalso } from './__falsos__/avaliacoes-gateway-falso'
import { obterResumoDaLoja } from './obter-resumo-da-loja'
import { obterResumoDoProduto } from './obter-resumo-do-produto'

// T-0703 · REQ-07-02, REQ-07-03, REQ-07-07: os resumos da loja e do produto, pela porta.

describe('obterResumoDaLoja', () => {
  test('devolve a nota 4,8, o total 12.400 e os 4 destaques', async () => {
    const resultado = await obterResumoDaLoja(criarAvaliacoesGatewayFalso())

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.nota?.formatada).toBe('4,8')
    expect(resultado.valor.total).toBe(12400)
    expect(resultado.valor.destaques).toHaveLength(4)
  })

  test('erro de rede sai como Result de falha, sem lançar', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    gateway.programarFalha('resumoDaLoja', erroDeRede('a API respondeu 500'))

    const resultado = await obterResumoDaLoja(gateway)

    expect(resultado).toEqual({ ok: false, erro: erroDeRede('a API respondeu 500') })
  })
})

describe('obterResumoDoProduto', () => {
  test("obterResumoDoProduto('3084') devolve a nota 4,9, o total 31 e 6 destaques", async () => {
    const gateway = criarAvaliacoesGatewayFalso()

    const resultado = await obterResumoDoProduto(gateway, '3084')

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.nota?.formatada).toBe('4,9')
    expect(resultado.valor.total).toBe(31)
    expect(resultado.valor.destaques).toHaveLength(6)
    expect(gateway.chamadas).toEqual([{ metodo: 'resumoDoProduto', produtoId: '3084' }])
  })

  test('se a porta mandar 8 destaques, entrega só os 6 primeiros', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    const seis = umResumo().destaques
    gateway.programarResumoDoProduto(
      umResumo({
        destaques: [...seis, umaAvaliacao({ id: 'x-7' }), umaAvaliacao({ id: 'x-8' })],
      }),
    )

    const resultado = await obterResumoDoProduto(gateway, '3084')

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.destaques.map((a) => a.id)).toEqual(seis.map((a) => a.id))
  })

  test('produto sem avaliações devolve sucesso com total 0 e nenhum destaque', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    gateway.programarResumoDoProduto(ResumoAvaliacoes.semAvaliacoes(true))

    const resultado = await obterResumoDoProduto(gateway, '4999')

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.total).toBe(0)
    expect(resultado.valor.destaques).toEqual([])
    expect(resultado.valor.temAvaliacoes()).toBe(false)
  })

  test.each(['', '  '])(
    'código de produto vazio ("%s") é recusado sem chamar a porta',
    async (id) => {
      const gateway = criarAvaliacoesGatewayFalso()

      const resultado = await obterResumoDoProduto(gateway, id)

      expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeValidacao' } })
      expect(gateway.chamadas).toEqual([])
    },
  )

  test('erro de rede sai como Result de falha, sem lançar', async () => {
    const gateway = criarAvaliacoesGatewayFalso()
    gateway.programarFalha('resumoDoProduto', erroDeRede('tempo esgotado'))

    const resultado = await obterResumoDoProduto(gateway, '3084')

    expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeRede' } })
  })
})
