import { describe, expect, test } from 'vitest'
import { rotas } from '#layers/shared'
import { umasOpcoesDeMedida } from '../domain/__fabricas__/opcoes-de-medida'
import { resolverBusca } from './resolver-busca'

// T-0504 · REQ-05-08, REQ-05-11 (docs/domain/catalogo.md): transforma a seleção feita na busca
// (largura/altura/aro, ou só o aro, vindo do formulário ou de um veículo escolhido) na rota de
// destino — sempre via `rotas.categoria`, nunca texto solto.

describe('resolverBusca', () => {
  test('a medida 225/45 R17 resolve para rotas.categoria("225-45-r17")', () => {
    const resultado = resolverBusca({ largura: 225, altura: 45, aro: '17' }, umasOpcoesDeMedida())

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor).toBe(rotas.categoria('225-45-r17'))
    expect(resultado.valor).toBe('/c/225-45-r17')
  })

  test('só o aro "17" resolve para a categoria do aro, /c/carros-aro-17', () => {
    const resultado = resolverBusca({ aro: '17' })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor).toBe('/c/carros-aro-17')
  })

  test('a medida escolhida a partir de um veículo resolve para a mesma rota da medida', () => {
    const daMedida = resolverBusca({ largura: 225, altura: 45, aro: '17' }, umasOpcoesDeMedida())
    const doVeiculo = resolverBusca({ largura: 225, altura: 45, aro: '17' })

    if (!daMedida.ok || !doVeiculo.ok) throw new Error('esperava sucesso')
    expect(doVeiculo.valor).toBe(daMedida.valor)
  })

  test('largura sem altura devolve MedidaInvalida dizendo o campo que falta', () => {
    const resultado = resolverBusca({ largura: 225 })

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.motivo).toBe('altura')
  })

  test('altura sem aro devolve MedidaInvalida dizendo o campo que falta', () => {
    const resultado = resolverBusca({ largura: 225, altura: 45 })

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.motivo).toBe('aro')
  })

  test('com as opções informadas, uma medida que não existe nelas devolve MedidaInvalida (sem_produto)', () => {
    const resultado = resolverBusca({ largura: 225, altura: 45, aro: '99' }, umasOpcoesDeMedida())

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.motivo).toBe('sem_produto')
  })

  test('sem as opções (falha de /busca/medidas), a medida válida resolve assim mesmo', () => {
    const resultado = resolverBusca({ largura: 225, altura: 45, aro: '99' })

    if (!resultado.ok) throw new Error('esperava sucesso')
    expect(resultado.valor).toBe('/c/225-45-r99')
  })
})
