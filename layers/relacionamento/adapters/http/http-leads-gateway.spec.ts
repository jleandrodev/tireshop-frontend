import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { criarClienteHttpFalso, erroDeRede, erroDeValidacao, naoEncontrado } from '#layers/shared'
import { InscricaoNewsletter } from '../../domain/inscricao-newsletter'
import { PedidoAviso } from '../../domain/pedido-aviso'
import { PedidoDeAvisoSchema } from './avise-me.schema'
import { criarHttpLeadsGateway } from './http-leads-gateway'
import { ConfirmacaoSchema, InscricaoNewsletterSchema } from './newsletter.schema'

// T-0216 · REQ-02-12, REQ-02-13 (ADR 0003, ADR 0004): o adaptador HTTP de `LeadsGateway`. 404/422
// e falha de rede já chegam prontos do `ClienteHttp` (ADR 0010) — o próprio kernel já cobre isso
// (cliente-http.spec.ts); aqui só a tradução do contexto.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')

function fixture(nome: string): unknown {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', `${nome}.json`), 'utf8'))
}

describe('InscricaoNewsletterSchema', () => {
  test('mocks/fixtures/newsletter.requisicao.json valida no schema', () => {
    expect(InscricaoNewsletterSchema.safeParse(fixture('newsletter.requisicao')).success).toBe(true)
  })
})

describe('ConfirmacaoSchema', () => {
  test('mocks/fixtures/confirmacao.json valida no schema', () => {
    expect(ConfirmacaoSchema.safeParse(fixture('confirmacao')).success).toBe(true)
  })

  test('sem "mensagem" é recusado', () => {
    expect(ConfirmacaoSchema.safeParse({}).success).toBe(false)
  })
})

describe('criarHttpLeadsGateway', () => {
  function inscricaoValida(whatsapp?: string): InscricaoNewsletter {
    const resultado = InscricaoNewsletter.de({ email: 'cliente@exemplo.com.br', whatsapp })
    if (!resultado.ok) throw new Error('inscrição de prova inválida')
    return resultado.valor
  }

  test('envia POST /newsletter com o corpo igual a newsletter.requisicao.json', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/newsletter', { mensagem: 'ok' })
    const gateway = criarHttpLeadsGateway(clienteHttp)

    await gateway.assinar(inscricaoValida('41999990000'))

    expect(clienteHttp.chamadas).toEqual([
      { metodo: 'POST', caminho: '/newsletter', corpo: fixture('newsletter.requisicao') },
    ])
  })

  test('sem WhatsApp, envia whatsapp: null', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/newsletter', { mensagem: 'ok' })
    const gateway = criarHttpLeadsGateway(clienteHttp)

    await gateway.assinar(inscricaoValida())

    expect(clienteHttp.chamadas[0]?.corpo).toEqual({
      email: 'cliente@exemplo.com.br',
      whatsapp: null,
    })
  })

  test('201 com { mensagem } vira a confirmação', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/newsletter', { mensagem: 'Inscrição confirmada!' })
    const gateway = criarHttpLeadsGateway(clienteHttp)

    const resultado = await gateway.assinar(inscricaoValida())

    expect(resultado).toEqual({ ok: true, valor: { mensagem: 'Inscrição confirmada!' } })
  })

  test('ErroDeValidacao vindo do ClienteHttp (422) é repassado com os campos', async () => {
    const clienteHttp = criarClienteHttpFalso()
    const erro = erroDeValidacao([{ campo: 'email', mensagem: 'e-mail já cadastrado' }])
    clienteHttp.programarFalha('/newsletter', erro)
    const gateway = criarHttpLeadsGateway(clienteHttp)

    const resultado = await gateway.assinar(inscricaoValida())

    expect(resultado).toEqual({ ok: false, erro })
  })

  test('falha de rede vira ErroDeRede', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/newsletter', erroDeRede('tempo esgotado'))
    const gateway = criarHttpLeadsGateway(clienteHttp)

    const resultado = await gateway.assinar(inscricaoValida())

    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })
})

// T-0412 · REQ-04-21 (docs/api/endpoints/relacionamento.md): o Avise-me do produto sem estoque.
describe('criarHttpLeadsGateway: pedirAviso', () => {
  const CAMINHO = '/produtos/4360/avise-me'

  function umPedido(email = 'cliente@exemplo.com.br'): PedidoAviso {
    const resultado = PedidoAviso.de({ produtoId: '4360', email })
    if (!resultado.ok) throw new Error('pedido de prova inválido')
    return resultado.valor
  }

  test('avise-me.requisicao.json valida no PedidoDeAvisoSchema', () => {
    expect(PedidoDeAvisoSchema.safeParse(fixture('avise-me.requisicao')).success).toBe(true)
  })

  test('envia POST /produtos/4360/avise-me com { "email": "cliente@exemplo.com.br" }', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso(CAMINHO, fixture('confirmacao'))

    await criarHttpLeadsGateway(clienteHttp).pedirAviso(umPedido())

    expect(clienteHttp.chamadas).toEqual([
      { metodo: 'POST', caminho: CAMINHO, corpo: fixture('avise-me.requisicao') },
    ])
  })

  test('201 com confirmacao.json devolve a mensagem da API', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso(CAMINHO, fixture('confirmacao'))

    const resultado = await criarHttpLeadsGateway(clienteHttp).pedirAviso(umPedido())

    expect(resultado).toEqual({
      ok: true,
      valor: {
        mensagem: 'Pronto: avisamos cliente@exemplo.com.br assim que o pneu voltar ao estoque.',
      },
    })
  })

  test('422 vira EmailInvalido, com a mensagem do servidor', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha(
      CAMINHO,
      erroDeValidacao([{ campo: 'email', mensagem: 'Este e-mail não recebe mensagens.' }]),
    )

    const resultado = await criarHttpLeadsGateway(clienteHttp).pedirAviso(umPedido())

    expect(resultado).toEqual({
      ok: false,
      erro: { tipo: 'EmailInvalido', motivo: 'Este e-mail não recebe mensagens.' },
    })
  })

  test('422 sem campos usa a mensagem padrão do e-mail', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha(CAMINHO, erroDeValidacao([]))

    const resultado = await criarHttpLeadsGateway(clienteHttp).pedirAviso(umPedido())

    expect(resultado).toEqual({
      ok: false,
      erro: { tipo: 'EmailInvalido', motivo: 'Digite um e-mail válido, como nome@exemplo.com.br.' },
    })
  })

  test('404 vira erro de produto não encontrado', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha(CAMINHO, naoEncontrado('Produto não encontrado'))

    const resultado = await criarHttpLeadsGateway(clienteHttp).pedirAviso(umPedido())

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('NaoEncontrado')
  })

  test('falha de rede vira ErroDeRede', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha(CAMINHO, erroDeRede('tempo esgotado'))

    const resultado = await criarHttpLeadsGateway(clienteHttp).pedirAviso(umPedido())

    expect(resultado.ok).toBe(false)
    if (resultado.ok) throw new Error('esperava falha')
    expect(resultado.erro.tipo).toBe('ErroDeRede')
  })
})

// T-1446 · REQ-14-16: o formulário de contato (proposta de contrato).
describe('criarHttpLeadsGateway · enviarContato', () => {
  const mensagem = {
    nome: 'Marina Exemplo',
    email: 'cliente@exemplo.com.br',
    telefone: '41999990000',
    assunto: 'pedido' as const,
    numeroPedido: null,
    mensagem: 'Quando chega o meu pedido?',
  }

  test('manda POST /contato com a mensagem e devolve a confirmação', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/contato', { mensagem: 'Recebida.' })

    const resultado = await criarHttpLeadsGateway(clienteHttp).enviarContato(mensagem)

    expect(resultado).toEqual({ ok: true, valor: { mensagem: 'Recebida.' } })
    expect(clienteHttp.chamadas[0]).toMatchObject({
      metodo: 'POST',
      caminho: '/contato',
      corpo: mensagem,
    })
  })

  test('falha de rede passa como ErroDeRede', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/contato', erroDeRede('tempo esgotado'))

    const resultado = await criarHttpLeadsGateway(clienteHttp).enviarContato(mensagem)

    expect(!resultado.ok && resultado.erro.tipo).toBe('ErroDeRede')
  })
})
