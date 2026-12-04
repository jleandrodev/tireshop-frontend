import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { criarClienteHttpFalso, naoAutorizado } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import { criarHttpContaGateway } from './http-conta-gateway'

// T-1439..T-1442 · REQ-14-09..REQ-14-12 (ADR 0004): o adaptador chama as 14 operações, valida e
// mapeia; resposta fora do contrato vira `ErroDeContrato` e o 401 chega como `NaoAutorizado`.
const fixture = (nome: string) =>
  JSON.parse(readFileSync(join(process.cwd(), 'mocks', 'fixtures', `${nome}.json`), 'utf8'))

// JSON do mock, inspecionado campo a campo pelos testes.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Campos = any

function montar() {
  const http = criarClienteHttpFalso()
  return { http, gateway: criarHttpContaGateway(http) }
}

describe('criarHttpContaGateway', () => {
  test('sessão, entrada, saída, cadastro e recuperação usam os caminhos do contrato', async () => {
    const { http, gateway } = montar()
    http.programarSucesso('/conta/sessao', fixture('conta-sessao'))

    await gateway.obterSessao()
    await gateway.entrar(fixture('conta-credenciais.requisicao'))
    await gateway.sair()
    await gateway.cadastrar(fixture('conta-cadastro.requisicao'))
    await gateway.recuperarSenha('a@exemplo.com.br')

    expect(http.chamadas.map((c) => `${c.metodo} ${c.caminho}`)).toEqual([
      'GET /conta/sessao',
      'POST /conta/sessao',
      'DELETE /conta/sessao',
      'POST /conta/cadastro',
      'POST /conta/recuperar-senha',
    ])
  })

  test('401 chega como NaoAutorizado', async () => {
    const { http, gateway } = montar()
    http.programarFalha('/conta/pedidos', naoAutorizado('Entre'))

    expect(await gateway.listarPedidos()).toEqual({
      ok: false,
      erro: { tipo: 'NaoAutorizado', mensagem: 'Entre' },
    })
  })

  test('mapeia a lista de pedidos: dinheiro, imagem e a URL do produto por rotas.*', async () => {
    const { http, gateway } = montar()
    http.programarSucesso('/conta/pedidos', fixture('conta-pedidos'))

    const resultado = await gateway.listarPedidos()

    if (!resultado.ok) throw new Error(resultado.erro.tipo)
    expect(resultado.valor).toHaveLength(5)
    expect(resultado.valor[1]!.total.formatar()).toMatch(/R\$\s2\.010,20/)
    expect(resultado.valor[1]!.itens[0]!.href).toMatch(/^\/p\/3084\//)
  })

  test('mapeia o pedido; produto sem slug fica sem link', async () => {
    const { http, gateway } = montar()
    const dto = fixture('conta-pedido')
    dto.itens[0].slug = null
    http.programarSucesso('/conta/pedidos/TS-100377', dto)

    const resultado = await gateway.obterPedido('TS-100377')

    if (!resultado.ok) throw new Error(resultado.erro.tipo)
    expect(resultado.valor.etapas).toHaveLength(5)
    expect(resultado.valor.pagamento.total).toEqual(resultado.valor.total)
    expect(resultado.valor.itens[0]!.href).toBeNull()
  })

  test.each([
    ['dinheiro negativo', (dto: Campos) => (dto.total.centavos = -1)],
    ['imagem sem largura', (dto: Campos) => (dto.itens[0].imagem.largura = 0)],
  ])('%s vira ErroDeContrato', async (_caso, estragar) => {
    const { http, gateway } = montar()
    const dto = fixture('conta-pedido')
    estragar(dto)
    http.programarSucesso('/conta/pedidos/TS-100377', dto)

    const resultado = await gateway.obterPedido('TS-100377')

    expect(resultado.ok ? 'ok' : resultado.erro.tipo).toBe('ErroDeContrato')
  })

  test('perfil, senha e endereços', async () => {
    const { http, gateway } = montar()
    http.programarSucesso('/conta/enderecos', fixture('conta-enderecos'))
    http.programarSucesso('/conta/enderecos/end-casa', fixture('conta-enderecos'))

    await gateway.obterPerfil()
    await gateway.salvarPerfil(fixture('conta-perfil.requisicao'))
    await gateway.trocarSenha(fixture('conta-senha.requisicao'))
    const lista = await gateway.listarEnderecos()
    await gateway.criarEndereco(fixture('conta-endereco.requisicao'))
    await gateway.alterarEndereco('end-casa', fixture('conta-endereco.requisicao'))
    await gateway.removerEndereco('end-casa')

    expect(lista.ok && lista.valor.map((e) => e.id)).toEqual(['end-casa', 'end-trabalho'])
    expect(http.chamadas.map((c) => `${c.metodo} ${c.caminho}`)).toEqual([
      'GET /conta/perfil',
      'PUT /conta/perfil',
      'PUT /conta/senha',
      'GET /conta/enderecos',
      'POST /conta/enderecos',
      'PUT /conta/enderecos/end-casa',
      'DELETE /conta/enderecos/end-casa',
    ])
  })
})
