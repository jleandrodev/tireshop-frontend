import { erroDeRede } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { criarBuscaPneuGatewayFalso } from './__falsos__/busca-pneu-gateway-falso'
import { listarOpcoesDeMedida } from './listar-opcoes-de-medida'
import { listarVeiculos } from './listar-veiculos'
import { umasOpcoesDeMedida } from '../domain/__fabricas__/opcoes-de-medida'
import { Medida } from '../domain/medida'
import type { OpcoesDeVeiculo } from '../domain/opcoes-de-veiculo'

// T-0503 · REQ-05-05, REQ-05-13 (contrato em proposta, na parte de veículos): os dois casos de
// uso só repassam a porta — `listarVeiculos` também recusa `modelo` sem `fabricante`, sem
// nem chamar a porta (a cascata não deixa pular etapa).

function umaMedida(largura: number, altura: number, aro: string): Medida {
  const resultado = Medida.de({ largura, altura, aro })
  if (!resultado.ok) throw new Error('medida de prova inválida')
  return resultado.valor
}

const BASE = { aviso: 'Não achou seu veículo?', ilustrativo: true }

function opcoesComFabricantes(): OpcoesDeVeiculo {
  return { ...BASE, fabricantes: ['Hyundai', 'Toyota'] }
}

function opcoesComModelos(): OpcoesDeVeiculo {
  return { ...BASE, fabricantes: ['Hyundai', 'Toyota'], modelos: ['i30', 'HB20'] }
}

function opcoesComVersoes(): OpcoesDeVeiculo {
  return {
    ...BASE,
    fabricantes: ['Hyundai', 'Toyota'],
    modelos: ['i30', 'HB20'],
    versoes: [{ versao: '1.8', ano: '2014 a 2017', medidas: [umaMedida(225, 45, '17')] }],
  }
}

describe('listarOpcoesDeMedida', () => {
  test('devolve as OpcoesDeMedida da porta', async () => {
    const gateway = criarBuscaPneuGatewayFalso()
    const esperado = umasOpcoesDeMedida()
    gateway.programarSucessoDeMedida(esperado)

    const resultado = await listarOpcoesDeMedida(gateway)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor).toBe(esperado)
  })
})

describe('listarVeiculos', () => {
  test('sem filtro devolve só os fabricantes', async () => {
    const gateway = criarBuscaPneuGatewayFalso()
    gateway.programarSucessoDeVeiculos(opcoesComFabricantes())

    const resultado = await listarVeiculos(gateway)

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.fabricantes).toEqual(['Hyundai', 'Toyota'])
    expect(resultado.valor.modelos).toBeUndefined()
    expect(gateway.chamadas).toEqual([undefined])
  })

  test('com fabricante repassa o filtro e devolve também os modelos', async () => {
    const gateway = criarBuscaPneuGatewayFalso()
    gateway.programarSucessoDeVeiculos(opcoesComModelos())

    const resultado = await listarVeiculos(gateway, { fabricante: 'Hyundai' })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.modelos).toEqual(['i30', 'HB20'])
    expect(gateway.chamadas).toEqual([{ fabricante: 'Hyundai' }])
  })

  test('com fabricante e modelo devolve as versões, cada uma com ano e medidas', async () => {
    const gateway = criarBuscaPneuGatewayFalso()
    gateway.programarSucessoDeVeiculos(opcoesComVersoes())

    const resultado = await listarVeiculos(gateway, { fabricante: 'Hyundai', modelo: 'i30' })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor.versoes).toHaveLength(1)
    expect(resultado.valor.versoes![0]!.ano).toBe('2014 a 2017')
    expect(resultado.valor.versoes![0]!.medidas[0]!.igual(umaMedida(225, 45, '17'))).toBe(true)
  })

  test('modelo sem fabricante é recusado sem chamar a porta', async () => {
    const gateway = criarBuscaPneuGatewayFalso()

    const resultado = await listarVeiculos(gateway, { modelo: 'i30' })

    expect(resultado.ok).toBe(false)
    expect(gateway.chamadas).toHaveLength(0)
  })

  test('erro da porta sai como Result de falha, sem lançar', async () => {
    const gateway = criarBuscaPneuGatewayFalso()
    gateway.programarFalhaDeVeiculos(erroDeRede('tempo esgotado'))

    const resultado = await listarVeiculos(gateway)

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })
})
