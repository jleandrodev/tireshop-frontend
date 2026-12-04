import { describe, expect, test } from 'vitest'
import { iniciais, primeiroNome } from './cliente'
import { cpfValido, mascararCpf } from './cpf'
import { cepFormatado, linhasDoEndereco, type DadosDoEndereco } from './endereco'
import {
  senhaForte,
  validarCadastro,
  validarCredenciais,
  validarEmail,
  validarEndereco,
  validarPerfil,
  validarTrocaDeSenha,
} from './formularios'
import {
  emAndamento,
  etapaAtual,
  filtrarPedidos,
  filtroDaConsulta,
  rotuloDaSituacao,
  rotuloDoDocumento,
  type SituacaoDoPedido,
} from './pedido'

// T-1439..T-1442 · REQ-14-09..REQ-14-12.

const endereco: DadosDoEndereco = {
  apelido: 'Casa',
  destinatario: 'Ana Souza',
  cep: '80010000',
  logradouro: 'Rua das Flores',
  numero: '120',
  complemento: null,
  bairro: 'Centro',
  cidade: 'Curitiba',
  uf: 'PR',
  principal: true,
}

const campos = (lista: { campo: string }[]) => lista.map((item) => item.campo)

describe('cliente', () => {
  test('primeiro nome e iniciais', () => {
    expect(primeiroNome('  Ana Souza Lima ')).toBe('Ana')
    expect(iniciais('Ana Souza Lima')).toBe('AL')
    expect(iniciais('ana')).toBe('A')
    expect(iniciais('')).toBe('')
    expect(primeiroNome('')).toBe('')
  })
})

describe('CPF', () => {
  test('confere os dígitos verificadores', () => {
    expect(cpfValido('529.982.247-25')).toBe(true)
    expect(cpfValido('529.982.247-24')).toBe(false)
    expect(cpfValido('111.111.111-11')).toBe(false)
    expect(cpfValido('123')).toBe(false)
  })

  test('mascara enquanto se digita', () => {
    expect(mascararCpf('529')).toBe('529')
    expect(mascararCpf('5299822')).toBe('529.982.2')
    expect(mascararCpf('52998224725999')).toBe('529.982.247-25')
  })
})

describe('endereço', () => {
  test('formata o CEP e monta as duas linhas, com e sem complemento', () => {
    expect(cepFormatado('80010000')).toBe('80010-000')
    expect(cepFormatado('800')).toBe('800')
    expect(linhasDoEndereco(endereco)[0]).toBe('Rua das Flores, 120')
    expect(linhasDoEndereco({ ...endereco, complemento: 'ap. 4' })[0]).toBe(
      'Rua das Flores, 120, ap. 4',
    )
    expect(linhasDoEndereco(endereco)[1]).toBe('Centro · Curitiba/PR · CEP 80010-000')
  })
})

describe('formulários', () => {
  test('a senha pede 8 caracteres, com letra e número', () => {
    expect(senhaForte('Tireshop@123')).toBe(true)
    expect(senhaForte('abc12')).toBe(false)
    expect(senhaForte('abcdefghij')).toBe(false)
    expect(senhaForte('1234567890')).toBe(false)
  })

  test('cada formulário devolve os campos recusados', () => {
    expect(campos(validarEmail('x'))).toEqual(['email'])
    expect(campos(validarCredenciais({ email: 'x', senha: '' }))).toEqual(['email', 'senha'])
    expect(
      campos(validarCadastro({ nome: 'Ana', email: 'x', cpf: '1', telefone: '1', senha: '1' })),
    ).toEqual(['nome', 'email', 'cpf', 'telefone', 'senha'])
    expect(
      validarCadastro({
        nome: 'Ana Souza',
        email: 'ana@exemplo.com.br',
        cpf: '529.982.247-25',
        telefone: '(41) 99999-0000',
        senha: 'segredo123',
      }),
    ).toEqual([])
    expect(campos(validarPerfil({ nome: '', email: '', telefone: '' }))).toEqual([
      'nome',
      'email',
      'telefone',
    ])
    expect(
      campos(validarTrocaDeSenha({ senhaAtual: '', novaSenha: 'curta', confirmacao: 'outra' })),
    ).toEqual(['senhaAtual', 'novaSenha', 'confirmacao'])
    expect(validarEndereco(endereco)).toEqual([])
    expect(
      campos(
        validarEndereco({
          ...endereco,
          apelido: ' ',
          destinatario: '',
          cep: '1',
          logradouro: '',
          numero: '',
          bairro: '',
          cidade: '',
          uf: 'XX',
        }),
      ),
    ).toHaveLength(8)
  })
})

describe('pedidos', () => {
  const pedidos = (
    ['aguardando_pagamento', 'em_separacao', 'em_transporte', 'entregue', 'cancelado'] as const
  ).map((situacao: SituacaoDoPedido) => ({ situacao }))

  test('filtra por andamento e entregues', () => {
    expect(filtrarPedidos(pedidos, 'todos')).toHaveLength(5)
    expect(filtrarPedidos(pedidos, 'andamento')).toHaveLength(3)
    expect(filtrarPedidos(pedidos, 'entregues')).toHaveLength(1)
    expect(emAndamento('cancelado')).toBe(false)
  })

  test('o filtro da consulta só aceita os conhecidos', () => {
    expect(filtroDaConsulta('andamento')).toBe('andamento')
    expect(filtroDaConsulta('entregues')).toBe('entregues')
    expect(filtroDaConsulta('x')).toBe('todos')
  })

  test('rótulos e etapa atual', () => {
    expect(rotuloDaSituacao('em_transporte')).toBe('Em transporte')
    expect(rotuloDoDocumento('nota_fiscal')).toBe('Nota Fiscal')
    expect(rotuloDoDocumento('termo_garantia')).toBe('Termo de Garantia')
    const etapa = (concluida: boolean) => ({ titulo: '', descricao: '', data: null, concluida })
    expect(etapaAtual([etapa(true), etapa(true), etapa(false)])).toBe(1)
    expect(etapaAtual([etapa(false)])).toBe(-1)
  })
})
