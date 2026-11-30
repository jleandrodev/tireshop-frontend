import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { criarClienteHttpFalso, erroDeRede, erroDeValidacao, naoEncontrado } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { criarHttpCarrinhoRepository } from './http-carrinho-repository'
import { CarrinhoSchema } from './carrinho.schema'

// T-0605 · REQ-06-05 (docs/api/openapi.yaml, Carrinho): o adaptador HTTP das quatro operações —
// o DTO nunca sai de adapters/, só o `Carrinho` do domínio.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')

function fixture(nome: string): unknown {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', `${nome}.json`), 'utf8'))
}

describe('criarHttpCarrinhoRepository', () => {
  test('obter() chama GET /carrinho e devolve o Carrinho', async () => {
    const dto = CarrinhoSchema.parse(fixture('carrinho'))
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/carrinho', dto)
    const repositorio = criarHttpCarrinhoRepository(clienteHttp)

    const resultado = await repositorio.obter()

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.quantidadeTotal()).toBe(2)
    expect(clienteHttp.chamadas).toEqual([
      { metodo: 'GET', caminho: '/carrinho', corpo: undefined, consulta: undefined },
    ])
  })

  test('adicionar("3084", 2) envia POST /carrinho/itens com o corpo de carrinho-item.requisicao.json', async () => {
    const dto = CarrinhoSchema.parse(fixture('carrinho'))
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/carrinho/itens', dto)
    const repositorio = criarHttpCarrinhoRepository(clienteHttp)

    const resultado = await repositorio.adicionar('3084', 2)

    expect(resultado.ok).toBe(true)
    expect(clienteHttp.chamadas).toEqual([
      {
        metodo: 'POST',
        caminho: '/carrinho/itens',
        corpo: fixture('carrinho-item.requisicao'),
      },
    ])
  })

  test('alterar("3084", 3) envia PATCH /carrinho/itens/3084 com { quantidade: 3 }', async () => {
    const dto = CarrinhoSchema.parse(fixture('carrinho'))
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/carrinho/itens/3084', dto)
    const repositorio = criarHttpCarrinhoRepository(clienteHttp)

    const resultado = await repositorio.alterar('3084', 3)

    expect(resultado.ok).toBe(true)
    expect(clienteHttp.chamadas).toEqual([
      { metodo: 'PATCH', caminho: '/carrinho/itens/3084', corpo: { quantidade: 3 } },
    ])
  })

  test('remover("3084") envia DELETE /carrinho/itens/3084 e devolve o carrinho da resposta', async () => {
    const dto = CarrinhoSchema.parse(fixture('carrinho-vazio'))
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/carrinho/itens/3084', dto)
    const repositorio = criarHttpCarrinhoRepository(clienteHttp)

    const resultado = await repositorio.remover('3084')

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.estaVazio()).toBe(true)
    expect(clienteHttp.chamadas).toEqual([
      { metodo: 'DELETE', caminho: '/carrinho/itens/3084', corpo: undefined },
    ])
  })

  test('422 no campo quantidade vira QuantidadeInvalida com a mensagem da API', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha(
      '/carrinho/itens',
      erroDeValidacao([{ campo: 'quantidade', mensagem: 'Quantidade acima do limite.' }]),
    )
    const repositorio = criarHttpCarrinhoRepository(clienteHttp)

    const resultado = await repositorio.adicionar('3084', 2)

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro).toEqual({
      tipo: 'QuantidadeInvalida',
      motivo: 'maximo',
      mensagem: 'Quantidade acima do limite.',
    })
  })

  test('422 no campo produtoId vira ProdutoIndisponivel com a mensagem da API', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha(
      '/carrinho/itens',
      erroDeValidacao([{ campo: 'produtoId', mensagem: 'Produto sem estoque.' }]),
    )
    const repositorio = criarHttpCarrinhoRepository(clienteHttp)

    const resultado = await repositorio.adicionar('3084', 2)

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro).toEqual({
      tipo: 'ProdutoIndisponivel',
      mensagem: 'Produto sem estoque.',
    })
  })

  test('404 vira NaoEncontrado', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/carrinho/itens/3084', naoEncontrado('Item não encontrado'))
    const repositorio = criarHttpCarrinhoRepository(clienteHttp)

    const resultado = await repositorio.remover('3084')

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro).toEqual({ tipo: 'NaoEncontrado', titulo: 'Item não encontrado' })
  })

  test('resposta fora do contrato (produto embutido inválido) vira ErroDeContrato', async () => {
    const dto = fixture('carrinho') as { itens: Array<{ produto: Record<string, unknown> }> }
    delete dto.itens[0]!.produto.nome
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/carrinho', dto)
    const repositorio = criarHttpCarrinhoRepository(clienteHttp)

    const resultado = await repositorio.obter()

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeContrato')
  })

  test('falha de rede vira ErroDeRede', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/carrinho', erroDeRede('falha ao chamar GET /carrinho'))
    const repositorio = criarHttpCarrinhoRepository(clienteHttp)

    const resultado = await repositorio.obter()

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })
})
