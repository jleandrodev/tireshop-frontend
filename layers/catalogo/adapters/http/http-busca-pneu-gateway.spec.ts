import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { criarClienteHttpFalso, erroDeRede } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { criarHttpBuscaPneuGateway } from './http-busca-pneu-gateway'
import { OpcoesDeMedidaSchema, OpcoesDeVeiculoSchema } from './busca.schema'

// T-0505 · REQ-05-13 (contrato em proposta, na parte de veículos): o adaptador HTTP do contexto
// — o DTO nunca sai de adapters/, só `OpcoesDeMedida`/`OpcoesDeVeiculo` do domínio.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')

function fixture(nome: string): unknown {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', `${nome}.json`), 'utf8'))
}

describe('OpcoesDeMedidaSchema', () => {
  test('busca-medidas.json valida no schema', () => {
    expect(OpcoesDeMedidaSchema.safeParse(fixture('busca-medidas')).success).toBe(true)
  })

  test('resposta sem arosPorMedida vira ErroDeContrato com o caminho', () => {
    const base = fixture('busca-medidas') as Record<string, unknown>
    const { arosPorMedida, ...semArosPorMedida } = base
    void arosPorMedida

    const resultado = OpcoesDeMedidaSchema.safeParse(semArosPorMedida)

    expect(resultado.success).toBe(false)
    if (resultado.success) throw new Error('esperava falha')
    expect(resultado.error.issues[0]?.path).toEqual(['arosPorMedida'])
  })
})

describe('OpcoesDeVeiculoSchema', () => {
  test('busca-veiculos.json valida no schema', () => {
    expect(OpcoesDeVeiculoSchema.safeParse(fixture('busca-veiculos')).success).toBe(true)
  })
})

describe('criarHttpBuscaPneuGateway', () => {
  test('obterOpcoesDeMedida() chama GET /busca/medidas e vira OpcoesDeMedida', async () => {
    const dto = OpcoesDeMedidaSchema.parse(fixture('busca-medidas'))
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/busca/medidas', dto)
    const gateway = criarHttpBuscaPneuGateway(clienteHttp)

    const resultado = await gateway.obterOpcoesDeMedida()

    expect(clienteHttp.chamadas[0]).toMatchObject({ metodo: 'GET', caminho: '/busca/medidas' })
    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.larguras()).toEqual(dto.larguras)
    expect(resultado.valor.alturasDe(225)).toEqual(dto.alturasPorLargura['225'])
  })

  test('obterVeiculos({fabricante, modelo}) chama GET /busca/veiculos com a consulta', async () => {
    const dto = OpcoesDeVeiculoSchema.parse(fixture('busca-veiculos'))
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/busca/veiculos', dto)
    const gateway = criarHttpBuscaPneuGateway(clienteHttp)

    const resultado = await gateway.obterVeiculos({ fabricante: 'Hyundai', modelo: 'i30' })

    expect(clienteHttp.chamadas[0]).toMatchObject({
      metodo: 'GET',
      caminho: '/busca/veiculos',
      consulta: { fabricante: 'Hyundai', modelo: 'i30' },
    })
    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.fabricantes).toHaveLength(28)
    expect(resultado.valor.modelos).toHaveLength(7)
    expect(resultado.valor.versoes![0]!.versao).toBe('1.8')
    expect(resultado.valor.versoes![0]!.ano).toBe('2014 a 2017')
    expect(resultado.valor.versoes![0]!.medidas[0]!.rotulo).toBe('225/45 R17')
  })

  test('ilustrativo e aviso chegam ao domínio', async () => {
    const dto = OpcoesDeVeiculoSchema.parse(fixture('busca-veiculos'))
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/busca/veiculos', dto)
    const gateway = criarHttpBuscaPneuGateway(clienteHttp)

    const resultado = await gateway.obterVeiculos()

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.ilustrativo).toBe(dto.ilustrativo)
    expect(resultado.valor.aviso).toBe(dto.aviso)
  })

  test('falha de rede vira ErroDeRede', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/busca/medidas', erroDeRede('tempo esgotado'))
    const gateway = criarHttpBuscaPneuGateway(clienteHttp)

    const resultado = await gateway.obterOpcoesDeMedida()

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })
})
