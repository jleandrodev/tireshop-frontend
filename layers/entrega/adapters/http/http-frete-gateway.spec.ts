import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { criarClienteHttpFalso, erroDeRede, erroDeValidacao, naoEncontrado } from '#layers/shared'
import { Cep } from '../../domain/cep'
import type { PedidoDeSimulacao } from '../../domain/portas'
import { PedidoDeSimulacaoSchema, SimulacaoDeFreteSchema } from './frete.schema'
import { criarHttpFreteGateway } from './http-frete-gateway'

// T-0411 · REQ-04-09 (docs/api/openapi.yaml, docs/api/endpoints/entrega.md): o adaptador HTTP de
// `FreteGateway`. O DTO não sai de adapters/.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')
const CAMINHO = '/frete/simulacoes'

function fixture(nome: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', `${nome}.json`), 'utf8'))
}

function umPedido(tipo: PedidoDeSimulacao['tipo'] = 'endereco'): PedidoDeSimulacao {
  const cep = Cep.criar('80010-000')
  if (!cep.ok) throw new Error('cep de prova inválido')
  return { cep: cep.valor, itens: [{ produtoId: '3084', quantidade: 4 }], tipo }
}

describe('schemas de frete', () => {
  test('frete-simulacao.requisicao.json valida no PedidoDeSimulacaoSchema', () => {
    expect(PedidoDeSimulacaoSchema.safeParse(fixture('frete-simulacao.requisicao')).success).toBe(
      true,
    )
  })

  test('frete-simulacao.json valida no SimulacaoDeFreteSchema', () => {
    expect(SimulacaoDeFreteSchema.safeParse(fixture('frete-simulacao')).success).toBe(true)
  })
})

describe('criarHttpFreteGateway', () => {
  test('envia POST /frete/simulacoes com o corpo de frete-simulacao.requisicao.json (CEP sem traço)', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso(CAMINHO, fixture('frete-simulacao'))

    await criarHttpFreteGateway(clienteHttp).simular(umPedido())

    expect(clienteHttp.chamadas).toEqual([
      { metodo: 'POST', caminho: CAMINHO, corpo: fixture('frete-simulacao.requisicao') },
    ])
  })

  test('frete-simulacao.json vira simulação de 2 a 4 dias úteis com frete grátis', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso(CAMINHO, fixture('frete-simulacao'))

    const resultado = await criarHttpFreteGateway(clienteHttp).simular(umPedido())

    if (!resultado.ok) throw new Error('esperava sucesso: ' + JSON.stringify(resultado.erro))
    expect(resultado.valor.prazo.minimoDiasUteis).toBe(2)
    expect(resultado.valor.prazo.maximoDiasUteis).toBe(4)
    expect(resultado.valor.frete).toBe('gratis')
    expect(resultado.valor.resumo()).toBe('Chega em 2 a 4 dias úteis · Frete grátis')
    expect(resultado.valor.mensagem).toBe('Chega em 2 a 4 dias úteis · Frete grátis')
  })

  test('mantém o tipo pedido (oficina) na simulação', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso(CAMINHO, fixture('frete-simulacao'))

    const resultado = await criarHttpFreteGateway(clienteHttp).simular(umPedido('oficina'))

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.tipo).toBe('oficina')
  })

  test('frete "valor" com 3990 centavos vira Dinheiro', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso(CAMINHO, {
      ...fixture('frete-simulacao'),
      frete: { tipo: 'valor', valor: { centavos: 3990, moeda: 'BRL' } },
    })

    const resultado = await criarHttpFreteGateway(clienteHttp).simular(umPedido())

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.textoDoFrete().replace(/\s/g, ' ')).toBe('R$ 39,90')
  })

  test('"a_calcular" vira o estado correspondente', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso(CAMINHO, {
      ...fixture('frete-simulacao'),
      frete: { tipo: 'a_calcular', valor: null },
    })

    const resultado = await criarHttpFreteGateway(clienteHttp).simular(umPedido())

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.frete).toBe('a_calcular')
  })

  test('422 com erros[].campo = "cep" vira CepNaoAtendido, com a mensagem do servidor', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha(
      CAMINHO,
      erroDeValidacao([{ campo: 'cep', mensagem: 'Ainda não entregamos neste CEP.' }]),
    )

    const resultado = await criarHttpFreteGateway(clienteHttp).simular(umPedido())

    expect(resultado).toEqual({
      ok: false,
      erro: { tipo: 'CepNaoAtendido', mensagem: 'Ainda não entregamos neste CEP.' },
    })
  })

  test.each([
    ['422 de outro campo', erroDeValidacao([{ campo: 'itens', mensagem: 'x' }])],
    ['404', naoEncontrado('x')],
  ])('%s vira ErroDeContrato', async (_motivo, erro) => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha(CAMINHO, erro)

    const resultado = await criarHttpFreteGateway(clienteHttp).simular(umPedido())

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeContrato')
  })

  test.each([
    ['sem prazo', { prazo: undefined }],
    ['prazo invertido', { prazo: { minimoDiasUteis: 5, maximoDiasUteis: 2 } }],
    ['frete "valor" sem valor', { frete: { tipo: 'valor', valor: null } }],
  ])('resposta fora do contrato (%s) vira ErroDeContrato', async (_motivo, sobrescritas) => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso(CAMINHO, { ...fixture('frete-simulacao'), ...sobrescritas })

    const resultado = await criarHttpFreteGateway(clienteHttp).simular(umPedido())

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeContrato')
  })

  test('falha de rede vira ErroDeRede', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha(CAMINHO, erroDeRede('tempo esgotado'))

    const resultado = await criarHttpFreteGateway(clienteHttp).simular(umPedido())

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })
})
