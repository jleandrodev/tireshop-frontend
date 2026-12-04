import { ok } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { cadastrar, entrar, obterSessao, recuperarSenha, sair } from './autenticacao'
import { criarContaGatewayFalso } from './__falsos__/conta-gateway-falso'
import {
  listarEnderecos,
  obterPerfil,
  removerEndereco,
  salvarEndereco,
  salvarPerfil,
  trocarSenha,
} from './meus-dados'
import { listarPedidos, obterPedido } from './meus-pedidos'

// T-1439..T-1442 · REQ-14-09..REQ-14-12: o caso de uso valida antes de chamar a porta e limpa os
// dados que ela recebe.

const endereco = {
  apelido: 'Casa',
  destinatario: 'Ana Souza',
  cep: '80010-000',
  logradouro: 'Rua das Flores',
  numero: '120',
  complemento: ' ',
  bairro: 'Centro',
  cidade: 'Curitiba',
  uf: 'PR',
  principal: false,
}

describe('autenticação', () => {
  test('entrar com dados inválidos não chama a porta', async () => {
    const gateway = criarContaGatewayFalso()

    const resultado = await entrar(gateway, { email: 'x', senha: '' })

    expect(resultado.ok).toBe(false)
    expect(gateway.chamadas).toEqual([])
  })

  test('entrar manda o e-mail em minúsculas', async () => {
    const gateway = criarContaGatewayFalso()

    await entrar(gateway, { email: ' Cliente@Exemplo.com.br ', senha: 'Tireshop@123' })

    expect(gateway.chamadas[0]?.argumentos[0]).toEqual({
      email: 'cliente@exemplo.com.br',
      senha: 'Tireshop@123',
    })
  })

  test('cadastrar manda CPF e telefone só com dígitos', async () => {
    const gateway = criarContaGatewayFalso()

    await cadastrar(gateway, {
      nome: 'Ana Souza',
      email: 'ANA@exemplo.com.br',
      cpf: '529.982.247-25',
      telefone: '(41) 99999-0000',
      senha: 'segredo123',
    })

    expect(gateway.chamadas[0]?.argumentos[0]).toMatchObject({
      email: 'ana@exemplo.com.br',
      cpf: '52998224725',
      telefone: '41999990000',
    })
  })

  test('recuperar a senha valida o e-mail; sessão e saída só repassam', async () => {
    const gateway = criarContaGatewayFalso()
    gateway.programar('obterSessao', ok({ cliente: null }))

    expect((await recuperarSenha(gateway, 'x')).ok).toBe(false)
    await recuperarSenha(gateway, 'ana@exemplo.com.br')
    await obterSessao(gateway)
    await sair(gateway)

    expect(gateway.chamadas.map((c) => c.metodo)).toEqual(['recuperarSenha', 'obterSessao', 'sair'])
  })
})

describe('meus dados', () => {
  test('perfil: lê, valida e salva', async () => {
    const gateway = criarContaGatewayFalso()

    await obterPerfil(gateway)
    expect((await salvarPerfil(gateway, { nome: 'Ana', email: 'x', telefone: '' })).ok).toBe(false)
    await salvarPerfil(gateway, {
      nome: 'Ana Souza ',
      email: 'Ana@exemplo.com.br',
      telefone: '(41) 3317-2251',
    })

    expect(gateway.chamadas.at(-1)?.argumentos[0]).toEqual({
      nome: 'Ana Souza',
      email: 'ana@exemplo.com.br',
      telefone: '4133172251',
    })
  })

  test('senha: a confirmação não vai para a API', async () => {
    const gateway = criarContaGatewayFalso()
    const base = { senhaAtual: 'antiga123', novaSenha: 'nova12345' }

    expect((await trocarSenha(gateway, { ...base, confirmacao: 'x' })).ok).toBe(false)
    await trocarSenha(gateway, { ...base, confirmacao: 'nova12345' })

    expect(gateway.chamadas).toEqual([{ metodo: 'trocarSenha', argumentos: [base] }])
  })

  test('endereços: cria sem id, altera com id, remove e lista', async () => {
    const gateway = criarContaGatewayFalso()

    expect((await salvarEndereco(gateway, { ...endereco, uf: '' })).ok).toBe(false)
    await salvarEndereco(gateway, endereco)
    await salvarEndereco(gateway, { ...endereco, complemento: 'ap. 4' }, 'e1')
    await removerEndereco(gateway, 'e1')
    await listarEnderecos(gateway)

    expect(gateway.chamadas.map((c) => c.metodo)).toEqual([
      'criarEndereco',
      'alterarEndereco',
      'removerEndereco',
      'listarEnderecos',
    ])
    expect(gateway.chamadas[0]?.argumentos[0]).toMatchObject({
      cep: '80010000',
      complemento: null,
    })
  })
})

describe('meus pedidos', () => {
  test('lista e obtém; número fora do formato nem chega à API', async () => {
    const gateway = criarContaGatewayFalso()

    await listarPedidos(gateway)
    await obterPedido(gateway, 'TS-102934')
    const invalido = await obterPedido(gateway, '../x')

    expect(invalido).toEqual({
      ok: false,
      erro: { tipo: 'NaoEncontrado', titulo: 'Pedido não encontrado' },
    })
    expect(gateway.chamadas.map((c) => c.metodo)).toEqual(['listarPedidos', 'obterPedido'])
  })
})
