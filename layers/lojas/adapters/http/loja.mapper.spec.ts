import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import type { Loja } from '../../domain/loja'
import { paraLoja } from './loja.mapper'
import { LojaSchema } from './loja.schema'

// T-1209 · REQ-12-14, REQ-12-25 (docs/api/openapi.yaml, Loja): o schema confere o contrato de
// `GET /lojas/{slug}`; o mapper traduz para o agregado, com a vitrine lida pelo Catálogo.

const raiz = join(import.meta.dirname, '..', '..', '..', '..')

type LojaJson = Record<string, unknown> & {
  banners: Array<{ imagemCelular: unknown; destino: { tipo: string; url: string | null } }>
  vitrine: Array<Record<string, unknown>>
  servicos: Array<{ foto: unknown }>
}

function fixture(nome: string): LojaJson {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', `${nome}.json`), 'utf8'))
}

function mapear(dado: unknown): Loja {
  const resultado = paraLoja(LojaSchema.parse(dado))
  if (!resultado.ok) throw new Error('esperava sucesso: ' + JSON.stringify(resultado.erro))
  return resultado.valor
}

function caminhoDoErro(dado: unknown): string | undefined {
  const validado = LojaSchema.safeParse(dado)
  return validado.success ? undefined : validado.error.issues[0]?.path.join('.')
}

describe('LojaSchema e paraLoja', () => {
  test('loja-curitiba.json: 3 banners, 4 produtos, 11 serviços, 6 grupos de marcas e 3 condições', () => {
    const loja = mapear(fixture('loja-curitiba'))

    expect(loja.slug).toBe('curitiba')
    expect(loja.banners).toHaveLength(3)
    expect(loja.vitrine).toHaveLength(4)
    expect(loja.servicos).toHaveLength(11)
    expect(loja.gruposDeMarcas()).toHaveLength(6)
    expect(loja.condicoes).toHaveLength(3)
    expect(loja.contato.whatsappsAlemDoTelefone()).toEqual(['5541984816579', '5541991558619'])
    expect(loja.vitrineIlustrativa).toBe(true)
    expect(loja.fechamento()).toBe('texto')
  })

  test('loja-novo-hamburgo.json: com agendamento, 5 banners e sem texto de apoio', () => {
    const loja = mapear(fixture('loja-novo-hamburgo'))

    expect(loja.temAgendamento()).toBe(true)
    expect(loja.agendamentoUrl).toBe('https://www.tireshop.com.br/Lojas/NovoHamburgo/Agendamento')
    expect(loja.banners).toHaveLength(5)
    expect(loja.textoApoio).toBeUndefined()
    expect(loja.fechamento()).toBe('faq')
  })

  test('loja-curitiba-sem-banners.json: abertura hero e sem vitrine', () => {
    const loja = mapear(fixture('loja-curitiba-sem-banners'))

    expect(loja.abertura()).toBe('hero')
    expect(loja.temVitrine()).toBe(false)
  })

  test('imagemCelular, cnpj, servicos[].foto e instagram nulos são aceitos', () => {
    const dado = fixture('loja-curitiba')
    dado.cnpj = null
    dado.instagram = null
    dado.servicos[0]!.foto = null
    dado.banners[0]!.imagemCelular = null

    const loja = mapear(dado)

    expect(loja.cnpj).toBeUndefined()
    expect(loja.contato.instagram).toBeUndefined()
    expect(loja.servicos[0]?.foto).toBeUndefined()
    expect(loja.banners[0]?.imagemCelular).toBeUndefined()
  })

  test('com imagemCelular e CNPJ, os dois chegam ao agregado', () => {
    const dado = fixture('loja-curitiba')
    dado.cnpj = '10.728.680/0001-18'
    dado.banners[0]!.imagemCelular = {
      src: '/img/b-celular.webp',
      largura: 800,
      altura: 400,
      alt: 'Promoção',
    }

    const loja = mapear(dado)

    expect(loja.cnpj).toBe('10.728.680/0001-18')
    expect(loja.banners[0]?.imagemCelular?.largura).toBe(800)
  })

  test('destino.tipo fora de mapa, whatsapp, orcamento e url é recusado', () => {
    const dado = fixture('loja-curitiba')
    dado.banners[0]!.destino = { tipo: 'loja-online', url: null }

    expect(caminhoDoErro(dado)).toBe('banners.0.destino.tipo')
  })

  test("tipo: 'url' com url: null é recusado; com a url, o banner leva a ela", () => {
    const semUrl = fixture('loja-curitiba')
    semUrl.banners[1]!.destino = { tipo: 'url', url: null }
    expect(caminhoDoErro(semUrl)).toBe('banners.1.destino.url')

    const comUrl = fixture('loja-curitiba')
    comUrl.banners[1]!.destino = { tipo: 'url', url: 'https://www.tireshop.com.br/yokohama' }
    const loja = mapear(comUrl)
    expect(loja.destinoDoBanner(loja.banners[1]!)).toBe('https://www.tireshop.com.br/yokohama')
  })

  test('cada produto da vitrine vira ProdutoResumo pelo leitor do Catálogo, com o preço de loja como veio', () => {
    const [primeiro] = mapear(fixture('loja-curitiba')).vitrine

    expect(primeiro?.id).toBe('3084')
    expect(primeiro?.preco?.parcelado.total.centavos).toBe(52900)
    expect(primeiro?.preco?.parcelado.parcelas).toBe(10)
    expect(primeiro?.preco?.parcelado.valorParcela.centavos).toBe(5290)
    expect(primeiro?.preco?.aVista.valor.centavos).toBe(49726)
    expect(primeiro?.preco?.aVista.descontoPercentual).toBe(6)
  })

  test('produto da vitrine fora do contrato vira ErroDeContrato com o caminho dentro da vitrine', () => {
    const dado = fixture('loja-curitiba')
    delete dado.vitrine[2]!.nome

    expect(paraLoja(LojaSchema.parse(dado))).toMatchObject({
      ok: false,
      erro: { tipo: 'ErroDeContrato', endpoint: 'GET /lojas/{slug}', caminho: 'vitrine.2.nome' },
    })
  })

  test('as 5 lojas de _base/lojas.json passam pelo schema e pelo mapper', () => {
    const lojas = JSON.parse(
      readFileSync(join(raiz, 'mocks', 'fixtures', '_base', 'lojas.json'), 'utf8'),
    ) as unknown[]

    expect(lojas.map((loja) => mapear(loja).slug)).toEqual([
      'novo-hamburgo',
      'joinville',
      'curitiba',
      'sao-paulo',
      'ribeirao-preto',
    ])
  })

  test('falta de orcamentoUrl é recusada, com o caminho do campo', () => {
    const dado = fixture('loja-curitiba')
    delete dado.orcamentoUrl

    expect(caminhoDoErro(dado)).toBe('orcamentoUrl')
  })

  test('marca de logo fora do contrato (sem largura) é recusada pelo schema, com o caminho', () => {
    const dado = fixture('loja-curitiba') as LojaJson & {
      marcas: Array<{ itens: Array<{ logo: Record<string, unknown> }> }>
    }
    delete dado.marcas[1]!.itens[3]!.logo.largura

    expect(caminhoDoErro(dado)).toBe('marcas.1.itens.3.logo.largura')
  })
})
