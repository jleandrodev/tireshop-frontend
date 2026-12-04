import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import type { BaseDaConta } from '../../../utils/mock-conta'
import type { PedidoDaRota, RespostaDaRota } from '../../../utils/mock-conta-rota'
import { responderCadastro } from './cadastro.post'
import { responderEnderecos } from './enderecos.get'
import { responderCriarEndereco } from './enderecos.post'
import { responderRemoverEndereco } from './enderecos/[id].delete'
import { responderAlterarEndereco } from './enderecos/[id].put'
import { responderPedidos } from './pedidos.get'
import { responderPedido } from './pedidos/[numero].get'
import { responderPerfil } from './perfil.get'
import { responderAlterarPerfil } from './perfil.put'
import { responderRecuperarSenha } from './recuperar-senha.post'
import { responderAlterarSenha } from './senha.put'
import { responderSair } from './sessao.delete'
import { responderSessao } from './sessao.get'
import { responderEntrar } from './sessao.post'

// T-1439..T-1442 · REQ-14-09..REQ-14-12 (ADR 0015): a conta no mock.

const base = JSON.parse(
  readFileSync(join(process.cwd(), 'mocks', 'fixtures', '_base', 'conta.json'), 'utf8'),
) as BaseDaConta

const DEMONSTRACAO = { email: 'cliente@exemplo.com.br', senha: 'Tireshop@123' }

// JSON do mock, inspecionado campo a campo pelos testes.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Campos = any

function pedido(extra: Partial<PedidoDaRota> = {}): PedidoDaRota {
  return { query: {}, instancia: '/api/mock/conta', sessaoId: undefined, base, ...extra }
}

function corpoDe(resposta: RespostaDaRota): Record<string, Campos> {
  if (resposta.tipo !== 'ok') throw new Error(`esperava ok, veio ${resposta.tipo}`)
  return resposta.corpo as Record<string, Campos>
}

async function entrar(credenciais = DEMONSTRACAO): Promise<string> {
  const resposta = await responderEntrar(pedido({ corpo: credenciais }))
  if (resposta.tipo !== 'ok' || !resposta.sessao) throw new Error(`não entrou: ${resposta.tipo}`)
  return resposta.sessao
}

let sequencia = 0
function umCadastro() {
  sequencia += 1
  return {
    nome: 'João Exemplo',
    email: `joao${sequencia}@exemplo.com.br`,
    cpf: '52998224725',
    telefone: '41988887777',
    senha: 'segredo123',
  }
}

describe('sessão', () => {
  test('a sessão nunca devolve credencial, nem para visitante', async () => {
    expect(corpoDe(await responderSessao(pedido()))).toEqual({ cliente: null })
    const sessaoId = await entrar()
    expect(corpoDe(await responderSessao(pedido({ sessaoId })))).toEqual({
      cliente: { nome: expect.any(String), email: DEMONSTRACAO.email },
    })
  })

  test('senha ou e-mail errados dão 401 com a mesma mensagem', async () => {
    for (const corpo of [
      { ...DEMONSTRACAO, senha: 'errada123' },
      { email: 'ninguem@exemplo.com.br', senha: 'x' },
      undefined,
    ]) {
      const resposta = await responderEntrar(pedido({ corpo }))
      expect(resposta).toMatchObject({
        tipo: 'nao_autorizado',
        status: 401,
        corpo: { title: 'E-mail ou senha incorretos.' },
      })
    }
  })

  test('sair apaga a sessão', async () => {
    const sessaoId = await entrar()

    const saida = await responderSair(pedido({ sessaoId }))

    expect(saida).toMatchObject({ tipo: 'ok', sessao: null })
    expect((await responderPedidos(pedido({ sessaoId }))).tipo).toBe('nao_autorizado')
  })

  test('as rotas da conta pedem sessão', async () => {
    for (const responder of [
      responderPedidos,
      responderPedido,
      responderPerfil,
      responderAlterarPerfil,
      responderAlterarSenha,
      responderEnderecos,
      responderCriarEndereco,
      responderAlterarEndereco,
      responderRemoverEndereco,
    ]) {
      expect((await responder(pedido({ sessaoId: 'inventada' }))).tipo).toBe('nao_autorizado')
    }
  })

  test('?_falha vale também aqui', async () => {
    expect(await responderSessao(pedido({ query: { _falha: '500' } }))).toMatchObject({
      tipo: 'falha',
      status: 500,
    })
  })
})

describe('cadastro e recuperação', () => {
  test('cria a conta, já entra, com pedidos vazios e CPF mascarado', async () => {
    const resposta = await responderCadastro(pedido({ corpo: umCadastro() }))
    if (resposta.tipo !== 'ok') throw new Error(resposta.tipo)
    const sessaoId = resposta.sessao!

    expect(resposta.status).toBe(201)
    expect(corpoDe(await responderPedidos(pedido({ sessaoId }))).itens).toEqual([])
    expect(corpoDe(await responderPerfil(pedido({ sessaoId }))).cpfMascarado).toBe('***.982.247-**')
  })

  test('recusa e-mail repetido, o da demonstração e dados incompletos', async () => {
    const dados = umCadastro()
    await responderCadastro(pedido({ corpo: dados }))

    for (const corpo of [dados, { ...umCadastro(), email: DEMONSTRACAO.email }, {}]) {
      expect((await responderCadastro(pedido({ corpo }))).tipo).toBe('invalido')
    }
  })

  test('recuperar a senha responde igual para conta que existe ou não', async () => {
    const existe = corpoDe(await responderRecuperarSenha(pedido({ corpo: DEMONSTRACAO })))
    const naoExiste = corpoDe(
      await responderRecuperarSenha(pedido({ corpo: { email: 'x@exemplo.com.br' } })),
    )

    expect(existe).toEqual(naoExiste)
    expect((await responderRecuperarSenha(pedido({ corpo: {} }))).tipo).toBe('invalido')
  })
})

describe('pedidos', () => {
  test('a demonstração tem pedidos em situações variadas, e o total bate com as parcelas', async () => {
    const sessaoId = await entrar()

    const itens = corpoDe(await responderPedidos(pedido({ sessaoId }))).itens as Campos[]

    expect(new Set(itens.map((p) => p.situacao)).size).toBe(5)
    expect(itens[0]).not.toHaveProperty('pagamento')
    for (const resumo of itens) {
      const detalhe = corpoDe(await responderPedido(pedido({ sessaoId, parametro: resumo.numero })))
      const { produtos, frete, desconto, total } = detalhe.pagamento
      expect(total.centavos).toBe(produtos.centavos + frete.centavos - desconto.centavos)
      expect(total).toEqual(resumo.total)
    }
  })

  test('número que não é da conta dá 404', async () => {
    const sessaoId = await entrar()

    const resposta = await responderPedido(pedido({ sessaoId, parametro: 'TS-000000' }))

    expect(resposta).toMatchObject({ tipo: 'nao_encontrado', status: 404 })
  })
})

describe('perfil, senha e endereços', () => {
  test('a conta de demonstração não troca e-mail nem senha', async () => {
    const sessaoId = await entrar()
    const perfil = { nome: 'Outra Pessoa', email: DEMONSTRACAO.email, telefone: '41999990000' }

    expect(corpoDe(await responderAlterarPerfil(pedido({ sessaoId, corpo: perfil }))).nome).toBe(
      'Outra Pessoa',
    )
    expect(
      (
        await responderAlterarPerfil(
          pedido({ sessaoId, corpo: { ...perfil, email: 'o@exemplo.com.br' } }),
        )
      ).tipo,
    ).toBe('invalido')
    const senha = { senhaAtual: DEMONSTRACAO.senha, novaSenha: 'outrasenha1' }
    expect((await responderAlterarSenha(pedido({ sessaoId, corpo: senha }))).tipo).toBe('invalido')
    // cada sessão de demonstração começa limpa
    const outra = await entrar()
    expect(corpoDe(await responderPerfil(pedido({ sessaoId: outra }))).nome).toBe('Marina Exemplo')
  })

  test('conta criada troca e-mail e senha, e entra com os novos', async () => {
    const dados = umCadastro()
    const criada = await responderCadastro(pedido({ corpo: dados }))
    if (criada.tipo !== 'ok') throw new Error(criada.tipo)
    const sessaoId = criada.sessao!
    const email = `novo.${dados.email}`

    await responderAlterarPerfil(pedido({ sessaoId, corpo: { ...dados, email } }))
    expect(
      (
        await responderAlterarSenha(
          pedido({ sessaoId, corpo: { senhaAtual: 'errada', novaSenha: 'outrasenha1' } }),
        )
      ).tipo,
    ).toBe('invalido')
    expect(
      (
        await responderAlterarSenha(
          pedido({ sessaoId, corpo: { senhaAtual: dados.senha, novaSenha: 'curta' } }),
        )
      ).tipo,
    ).toBe('invalido')
    await responderAlterarSenha(
      pedido({ sessaoId, corpo: { senhaAtual: dados.senha, novaSenha: 'outrasenha1' } }),
    )

    expect(await entrar({ email, senha: 'outrasenha1' })).toBeTruthy()
  })

  test('endereços: incluir, alterar e remover mantêm um só principal', async () => {
    const sessaoId = await entrar()
    const { id: _id, ...novo } = base.enderecos[1]!
    const principais = (resposta: RespostaDaRota) =>
      (corpoDe(resposta).itens as Campos[]).filter((e) => e.principal)

    const criada = await responderCriarEndereco(
      pedido({ sessaoId, corpo: { ...novo, principal: true } }),
    )
    expect(corpoDe(criada).itens).toHaveLength(3)
    expect(principais(criada)).toHaveLength(1)

    const alterada = await responderAlterarEndereco(
      pedido({ sessaoId, parametro: 'end-casa', corpo: { ...novo, apelido: 'Sítio' } }),
    )
    expect(principais(alterada)).toHaveLength(1)

    const removida = await responderRemoverEndereco(
      pedido({ sessaoId, parametro: principais(alterada)[0].id }),
    )
    expect(principais(removida)).toHaveLength(1)

    expect((await responderCriarEndereco(pedido({ sessaoId, corpo: {} }))).tipo).toBe('invalido')
    expect(
      (await responderAlterarEndereco(pedido({ sessaoId, parametro: 'end-casa', corpo: {} }))).tipo,
    ).toBe('invalido')
    for (const responder of [responderAlterarEndereco, responderRemoverEndereco]) {
      expect((await responder(pedido({ sessaoId, parametro: 'nao-existe' }))).tipo).toBe(
        'nao_encontrado',
      )
    }
  })
})
