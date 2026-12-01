import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { criarClienteHttpFalso, erroDeRede, HtmlSeguro, Imagem } from '#layers/shared'
import { criarHttpConteudoRepository } from './http-conteudo-repository'
import { paraInstitucional } from './institucional.mapper'
import { InstitucionalSchema } from './institucional.schema'
import { PoliticaSchema } from './politica.schema'

// T-1104 · REQ-11-13 (ADR 0004): `GET /institucional`, com o bloco de vídeo.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')

type Bruto = Record<string, unknown> & {
  secoes: Array<{ titulo: string | null; blocos: Array<Record<string, unknown>> }>
}

function ler<T>(nome: string): T {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', nome), 'utf8')) as T
}

function institucional(): Bruto {
  return ler<Bruto>('institucional.json')
}

function mapear(dado: unknown) {
  const validado = InstitucionalSchema.safeParse(dado)
  if (!validado.success) throw new Error('schema: ' + JSON.stringify(validado.error.issues))
  return paraInstitucional(validado.data)
}

function mapearComSucesso(dado: unknown = institucional()) {
  const resultado = mapear(dado)
  if (!resultado.ok) throw new Error('esperava sucesso: ' + JSON.stringify(resultado.erro))
  return resultado.valor
}

describe('InstitucionalSchema e paraInstitucional', () => {
  test('institucional.json vira um Institucional com 4 seções, 4 fatos e 3 fotos de estoque', () => {
    const valor = mapearComSucesso()

    expect(valor.titulo).toBe('Olá, somos a TireShop!')
    expect(valor.secoes).toHaveLength(4)
    expect(valor.fatos).toHaveLength(4)
    expect(valor.estoque.fotos).toHaveLength(3)
    for (const foto of valor.estoque.fotos) expect(foto).toBeInstanceOf(Imagem)
  })

  test('o bloco video vira o tipo do domínio, com a capa de 960×540', () => {
    const [video] = mapearComSucesso().secoes[0]!.blocos.filter((bloco) => bloco.tipo === 'video')

    expect(video?.tipo === 'video' && video.video).toMatchObject({
      id: 'NUM0AGJL3dU',
      provedor: 'youtube',
      titulo: 'TireShop - A evolução nos conecta com você!',
      canal: 'Canal da TireShop',
      capa: { src: '/img/institucional/video-NUM0AGJL3dU.webp', largura: 960, altura: 540 },
    })
    expect(video?.tipo === 'video' && video.video.capa).toBeInstanceOf(Imagem)
  })

  test('secoes[0].titulo: null e video.canal: null são aceitos', () => {
    const dado = institucional()
    const video = dado.secoes[0]!.blocos.find((bloco) => bloco.tipo === 'video')!
    ;(video.video as Record<string, unknown>).canal = null

    const valor = mapearComSucesso(dado)

    expect(valor.secoes[0]!.titulo).toBeNull()
    const bloco = valor.secoes[0]!.blocos.find((item) => item.tipo === 'video')
    expect(bloco?.tipo === 'video' && bloco.video.canal).toBeNull()
  })

  test('provedor diferente de youtube é recusado pelo schema', () => {
    const dado = institucional()
    const video = dado.secoes[0]!.blocos.find((bloco) => bloco.tipo === 'video')!
    ;(video.video as Record<string, unknown>).provedor = 'vimeo'

    const validado = InstitucionalSchema.safeParse(dado)

    expect(validado.success).toBe(false)
    expect(validado.error?.issues[0]?.path.join('.')).toBe('secoes.0.blocos.2.video.provedor')
  })

  test('os links do texto ("pneus agrícolas") passam pelo HtmlSeguro; um <iframe> é recusado', () => {
    const paragrafo = mapearComSucesso().secoes[2]!.blocos[1]!
    expect(paragrafo.tipo === 'paragrafo' && paragrafo.html).toBeInstanceOf(HtmlSeguro)
    expect(paragrafo.tipo === 'paragrafo' && paragrafo.html.html).toContain('pneus agrícolas</a>')

    const dado = institucional()
    dado.secoes[1]!.blocos[0]!.html = '<iframe src="https://x"></iframe>'
    expect(mapear(dado)).toMatchObject({
      ok: false,
      erro: {
        tipo: 'ErroDeContrato',
        endpoint: 'GET /institucional',
        caminho: 'secoes.1.blocos.0.html',
      },
    })
  })

  test('as políticas continuam validando depois de o BlocoDeTextoSchema ganhar o tipo video', () => {
    for (const politica of ler<unknown[]>('_base/politicas.json')) {
      expect(PoliticaSchema.safeParse(politica).success).toBe(true)
    }
  })
})

describe('criarHttpConteudoRepository.institucional', () => {
  test('chama GET /institucional e devolve o Institucional', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarSucesso('/institucional', institucional())

    const resultado = await criarHttpConteudoRepository(clienteHttp).institucional()

    expect(resultado.ok && resultado.valor.fatos[0]?.titulo).toBe('Desde 2001')
    expect(clienteHttp.chamadas.map((chamada) => chamada.caminho)).toEqual(['/institucional'])
  })

  test('500 vira ErroDeRede', async () => {
    const clienteHttp = criarClienteHttpFalso()
    clienteHttp.programarFalha('/institucional', erroDeRede('a API respondeu 500'))

    expect(await criarHttpConteudoRepository(clienteHttp).institucional()).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeRede' },
    })
  })

  test('resposta sem fatos vira ErroDeContrato com o caminho fatos', async () => {
    const clienteHttp = criarClienteHttpFalso()
    const { fatos: _fatos, ...semFatos } = institucional()
    clienteHttp.programarSucesso('/institucional', semFatos)

    expect(await criarHttpConteudoRepository(clienteHttp).institucional()).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato', endpoint: 'GET /institucional', caminho: 'fatos' },
    })
  })
})
