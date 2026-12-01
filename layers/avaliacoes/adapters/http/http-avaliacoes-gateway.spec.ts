import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import {
  criarClienteHttpFalso,
  erroDeRede,
  erroDeValidacao,
  naoEncontrado,
  Pagina,
} from '#layers/shared'
import { criarHttpAvaliacoesGateway } from './http-avaliacoes-gateway'

// T-0706 · REQ-07-07, REQ-07-09: o adaptador HTTP de `AvaliacoesGateway` chama os três endpoints
// da API da TireShop, e só eles.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')
const RESUMO_DA_LOJA = '/avaliacoes/resumo'
const RESUMO_DO_3084 = '/produtos/3084/avaliacoes/resumo'
const LISTA_DO_3084 = '/produtos/3084/avaliacoes'

function fixture(nome: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', `${nome}.json`), 'utf8'))
}

function comFixtures() {
  const clienteHttp = criarClienteHttpFalso()
  clienteHttp.programarSucesso(RESUMO_DA_LOJA, fixture('avaliacoes-resumo'))
  clienteHttp.programarSucesso(RESUMO_DO_3084, fixture('produto-3084-avaliacoes-resumo'))
  clienteHttp.programarSucesso(LISTA_DO_3084, fixture('produto-3084-avaliacoes'))
  return { clienteHttp, gateway: criarHttpAvaliacoesGateway(clienteHttp) }
}

describe('criarHttpAvaliacoesGateway', () => {
  test('resumoDaLoja() faz GET /avaliacoes/resumo', async () => {
    const { clienteHttp, gateway } = comFixtures()

    const resultado = await gateway.resumoDaLoja()

    expect(clienteHttp.chamadas).toEqual([
      { metodo: 'GET', caminho: RESUMO_DA_LOJA, corpo: undefined, consulta: undefined },
    ])
    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.total).toBe(12400)
  })

  test("resumoDoProduto('3084') faz GET /produtos/3084/avaliacoes/resumo", async () => {
    const { clienteHttp, gateway } = comFixtures()

    const resultado = await gateway.resumoDoProduto('3084')

    expect(clienteHttp.chamadas.map((c) => `${c.metodo} ${c.caminho}`)).toEqual([
      `GET ${RESUMO_DO_3084}`,
    ])
    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.nota?.formatada).toBe('4,9')
    expect(resultado.valor.destaques).toHaveLength(6)
  })

  test("doProduto('3084', 1) pede deslocamento=6&limite=5; a página 3 pede deslocamento=16&limite=5", async () => {
    const { clienteHttp, gateway } = comFixtures()

    await gateway.doProduto('3084', 1)
    await gateway.doProduto('3084', 3)

    expect(clienteHttp.chamadas.map((c) => [c.caminho, c.consulta])).toEqual([
      [LISTA_DO_3084, { deslocamento: 6, limite: 5 }],
      [LISTA_DO_3084, { deslocamento: 16, limite: 5 }],
    ])
  })

  test('a resposta da página vira Pagina<Avaliacao> com total 31', async () => {
    const { gateway } = comFixtures()

    const resultado = await gateway.doProduto('3084', 1)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor).toBeInstanceOf(Pagina)
    expect(resultado.valor.total).toBe(31)
    expect(resultado.valor.itens.map((a) => a.id)).toEqual([
      '3084-7',
      '3084-8',
      '3084-9',
      '3084-10',
      '3084-11',
    ])
  })

  test('404 do produto vira lista vazia com total 0, e resumo sem avaliações (não é erro de tela)', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/produtos/9999/avaliacoes', naoEncontrado('Produto não encontrado'))
    clienteHttp.programarFalha(
      '/produtos/9999/avaliacoes/resumo',
      naoEncontrado('Produto não encontrado'),
    )
    const gateway = criarHttpAvaliacoesGateway(clienteHttp)

    const lista = await gateway.doProduto('9999', 1)
    const resumo = await gateway.resumoDoProduto('9999')

    if (!lista.ok || !resumo.ok) throw new Error('esperava sucesso')
    expect(lista.valor.itens).toEqual([])
    expect(lista.valor.total).toBe(0)
    expect(resumo.valor.total).toBe(0)
    expect(resumo.valor.temAvaliacoes()).toBe(false)
  })

  test.each([
    ['resumo da loja', RESUMO_DA_LOJA, 'resumoDaLoja'],
    ['resumo do produto', RESUMO_DO_3084, 'resumoDoProduto'],
    ['lista', LISTA_DO_3084, 'doProduto'],
  ] as const)(
    'resposta fora do contrato (%s) vira ErroDeContrato',
    async (_nome, caminho, metodo) => {
      const clienteHttp = criarClienteHttpFalso()
      clienteHttp.programarSucesso(caminho, { nota: 9, total: -1 })
      const gateway = criarHttpAvaliacoesGateway(clienteHttp)

      const resultado =
        metodo === 'resumoDaLoja'
          ? await gateway.resumoDaLoja()
          : metodo === 'resumoDoProduto'
            ? await gateway.resumoDoProduto('3084')
            : await gateway.doProduto('3084', 1)

      expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeContrato' } })
    },
  )

  test('404 no resumo da loja e 422 em qualquer um viram ErroDeContrato', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha(RESUMO_DA_LOJA, naoEncontrado('x'))
    clienteHttp.programarFalha(LISTA_DO_3084, erroDeValidacao([{ campo: 'limite', mensagem: 'x' }]))
    const gateway = criarHttpAvaliacoesGateway(clienteHttp)

    expect(await gateway.resumoDaLoja()).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato' },
    })
    expect(await gateway.doProduto('3084', 1)).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato' },
    })
  })

  test('falha de rede e 5xx viram ErroDeRede', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha(RESUMO_DA_LOJA, erroDeRede('falha ao chamar GET /avaliacoes/resumo'))
    clienteHttp.programarFalha(RESUMO_DO_3084, erroDeRede('a API respondeu 500'))
    clienteHttp.programarFalha(LISTA_DO_3084, erroDeRede('a API respondeu 503'))
    const gateway = criarHttpAvaliacoesGateway(clienteHttp)

    for (const resultado of [
      await gateway.resumoDaLoja(),
      await gateway.resumoDoProduto('3084'),
      await gateway.doProduto('3084', 2),
    ]) {
      expect(resultado).toMatchObject({ ok: false, erro: { tipo: 'ErroDeRede' } })
    }
  })

  test('toda chamada usa o apiBase do ClienteHttp: só caminhos relativos, nenhum outro domínio', async () => {
    const { clienteHttp, gateway } = comFixtures()

    await gateway.resumoDaLoja()
    await gateway.resumoDoProduto('3084')
    await gateway.doProduto('3084', 2)

    expect(clienteHttp.chamadas).toHaveLength(3)
    for (const chamada of clienteHttp.chamadas) {
      expect(chamada.caminho).toMatch(/^\/(avaliacoes|produtos)\//)
      expect(chamada.caminho).not.toMatch(/https?:|\/\/|trustvox/i)
    }
  })
})
