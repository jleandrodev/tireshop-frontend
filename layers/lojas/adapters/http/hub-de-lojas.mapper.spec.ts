import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { HtmlSeguro } from '#layers/shared'
import { describe, expect, test } from 'vitest'
import type { HubDeLojas } from '../../domain/hub-de-lojas'
import { paraHubDeLojas } from './hub-de-lojas.mapper'
import { HubDeLojasSchema } from './hub-de-lojas.schema'

// T-1208 · REQ-12-25 (docs/api/openapi.yaml, HubDeLojas): o schema confere o contrato de `GET
// /lojas`; o mapper traduz para o modelo do contexto.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')

type HubJson = {
  textoApoio: { titulo: string | null; html: string } | null
  faq: unknown[]
  lojas: Array<Record<string, unknown>>
}

function hubJson(): HubJson {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', 'lojas.json'), 'utf8'))
}

function mapear(dado: unknown): HubDeLojas {
  const resultado = paraHubDeLojas(HubDeLojasSchema.parse(dado))
  if (!resultado.ok) throw new Error('esperava sucesso: ' + JSON.stringify(resultado.erro))
  return resultado.valor
}

function caminhoDoErro(dado: unknown): string | undefined {
  const validado = HubDeLojasSchema.safeParse(dado)
  return validado.success ? undefined : validado.error.issues[0]?.path.join('.')
}

describe('HubDeLojasSchema e paraHubDeLojas', () => {
  test('lojas.json valida e vira um hub com 5 lojas, 8 perguntas e texto de apoio', () => {
    const hub = mapear(hubJson())

    expect(hub.lojas).toHaveLength(5)
    expect(hub.lojas[0]?.slug).toBe('novo-hamburgo')
    expect(hub.faq).toHaveLength(8)
    expect(hub.textoApoio).toBeDefined()
    expect(hub.titulo).toBe('Lojas físicas TireShop: pneus e serviços automotivos')
  })

  test('textoApoio.titulo: null é aceito; o HTML do texto (que começa por um h2) vira HtmlSeguro', () => {
    const hub = mapear(hubJson())

    expect(hub.textoApoio?.titulo).toBeNull()
    expect(hub.textoApoio?.html).toBeInstanceOf(HtmlSeguro)
    expect(hub.textoApoio?.html.html).toMatch(/^<h2>Lojas físicas TireShop/)
    expect(hub.faq[0]?.resposta).toBeInstanceOf(HtmlSeguro)
  })

  test('agendamentoUrl: null vira loja sem agendamento', () => {
    const hub = mapear(hubJson())
    const curitiba = hub.lojas.find((loja) => loja.slug === 'curitiba')

    expect(curitiba?.agendamentoUrl).toBeUndefined()
    expect(curitiba?.temAgendamento()).toBe(false)
    expect(hub.cidadesComAgendamento()).toEqual(['Novo Hamburgo', 'Ribeirão Preto'])
  })

  test('uf com 3 letras e whatsapp: [] são recusados pelo schema, com o caminho', () => {
    const comUf = hubJson()
    comUf.lojas[1]!.uf = 'SCC'
    expect(caminhoDoErro(comUf)).toBe('lojas.1.uf')

    const semWhatsapp = hubJson()
    semWhatsapp.lojas[2]!.whatsapp = []
    expect(caminhoDoErro(semWhatsapp)).toBe('lojas.2.whatsapp')
  })

  test('textoApoio: null e faq: [] são aceitos', () => {
    const dado = hubJson()
    dado.textoApoio = null
    dado.faq = []

    const hub = mapear(dado)

    expect(hub.textoApoio).toBeUndefined()
    expect(hub.faq).toEqual([])
    expect(hub.fechamento()).toBe('nada')
  })

  test('campo a mais é ignorado', () => {
    const dado = { ...hubJson(), campoNovo: 1 }
    dado.lojas[0]!.outroCampo = 'x'

    expect(mapear(dado).lojas).toHaveLength(5)
  })

  test('WhatsApp fora do formato (o schema aceita, o domínio não) vira ErroDeContrato com o caminho', () => {
    const dado = hubJson()
    dado.lojas[3]!.whatsapp = ['(11) 94720-9397']

    const resultado = paraHubDeLojas(HubDeLojasSchema.parse(dado))

    expect(resultado).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato', endpoint: 'GET /lojas', caminho: 'lojas.3.whatsapp' },
    })
  })

  test('HTML fora da lista branca no texto de apoio vira ErroDeContrato', () => {
    const dado = hubJson()
    dado.textoApoio = { titulo: null, html: '<script>alert(1)</script>' }

    expect(paraHubDeLojas(HubDeLojasSchema.parse(dado))).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato', caminho: 'textoApoio.html' },
    })
  })
})
