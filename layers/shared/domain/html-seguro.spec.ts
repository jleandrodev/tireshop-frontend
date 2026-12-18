import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import { HtmlSeguro } from './html-seguro'

// T-0104 · REQ-01-05 (RNF-06, ADR 0004): HtmlSeguro só aceita a lista branca de tags. Roda em
// node, sem DOM: o kernel recusa o que não é seguro, não conserta (quem conserta é o backend).

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')

function aceita(html: string, opcoes?: { tabelas?: boolean }): boolean {
  return HtmlSeguro.criar(html, opcoes).ok
}

describe('HtmlSeguro.criar: tags', () => {
  test.each(['p', 'h2', 'h3', 'ul', 'ol', 'li', 'strong', 'em', 'a', 'br'])(
    'aceita <%s>',
    (tag) => {
      expect(aceita(`<${tag}>texto</${tag}>`)).toBe(true)
    },
  )

  test.each(['script', 'style', 'iframe', 'img'])('recusa <%s>, dizendo a tag', (tag) => {
    const resultado = HtmlSeguro.criar(`<${tag}>x</${tag}>`)

    expect(resultado.ok).toBe(false)
    expect(!resultado.ok && resultado.erro.mensagem).toContain(tag)
  })

  test('table, tr e td só passam com { tabelas: true }', () => {
    const html = '<table><tr><td>pneu</td></tr></table>'

    expect(aceita(html)).toBe(false)
    expect(aceita(html, { tabelas: true })).toBe(true)
  })

  test('thead, tbody e th também passam com { tabelas: true } (T-0409, descrição do produto)', () => {
    const html =
      '<table><thead><tr><th>a</th></tr></thead><tbody><tr><td>b</td></tr></tbody></table>'

    expect(aceita(html)).toBe(false)
    expect(aceita(html, { tabelas: true })).toBe(true)
  })
})

describe('HtmlSeguro.criar: atributos', () => {
  test.each(['onclick', 'style', 'class'])('recusa o atributo %s, dizendo o nome', (atributo) => {
    const resultado = HtmlSeguro.criar(`<p ${atributo}="x">texto</p>`)

    expect(resultado.ok).toBe(false)
    expect(!resultado.ok && resultado.erro.mensagem).toContain(atributo)
  })

  test('aceita href em <a>', () => {
    expect(aceita('<a href="/ajuda/garantia">garantia</a>')).toBe(true)
  })

  test('aceita rel em <a> (T-1208: o texto de apoio das lojas traz rel="noopener")', () => {
    expect(aceita('<a href="https://www.tireshop.com.br/Contato" rel="noopener">contato</a>')).toBe(
      true,
    )
  })
})

describe('HtmlSeguro.criar: esquema do href', () => {
  test('recusa javascript:', () => {
    expect(aceita('<a href="javascript:alert(1)">x</a>')).toBe(false)
  })

  test.each([
    ['https:', 'https://www.tireshop.com.br/pneu'],
    ['mailto:', 'mailto:contato@tireshop.com.br'],
    ['tel:', 'tel:+554133172251'],
    ['caminho', '/ajuda/garantia'],
    ['âncora', '#faq-medida'],
  ])('aceita %s', (_rotulo, href) => {
    expect(aceita(`<a href="${href}">x</a>`)).toBe(true)
  })
})

describe('HtmlSeguro.criar: texto puro', () => {
  test('aceita texto sem tag nenhuma', () => {
    expect(aceita('só texto, sem tag')).toBe(true)
  })

  test('aceita texto vazio', () => {
    expect(aceita('')).toBe(true)
  })
})

describe('HtmlSeguro.criar: fixture real', () => {
  test('os textos de apoio e as respostas do hub e das lojas (lojas.json, _base/lojas.json) são aceitos', () => {
    const ler = (nome: string) =>
      JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', nome), 'utf8')) as unknown
    const hub = ler('lojas.json') as {
      textoApoio: { html: string }
      faq: { respostaHtml: string }[]
    }
    const lojas = ler('_base/lojas.json') as {
      textoApoio: { html: string } | null
      faq: { respostaHtml: string }[]
    }[]
    const textos = [hub, ...lojas].flatMap((item) => [
      ...(item.textoApoio ? [item.textoApoio.html] : []),
      ...item.faq.map((pergunta) => pergunta.respostaHtml),
    ])

    expect(textos.filter((html) => !HtmlSeguro.criar(html).ok)).toEqual([])
  })

  test('o texto de apoio de categoria-pneus-para-carros.json é aceito sem alteração', () => {
    const fixture = JSON.parse(
      readFileSync(join(raiz, 'mocks', 'fixtures', 'categoria-pneus-para-carros.json'), 'utf8'),
    ) as { textoApoio: { html: string } }

    const resultado = HtmlSeguro.criar(fixture.textoApoio.html)

    expect(resultado.ok, !resultado.ok ? resultado.erro.mensagem : '').toBe(true)
    expect(resultado.ok && resultado.valor.html).toBe(fixture.textoApoio.html)
  })
})

describe('HtmlSeguro.criar: link sem texto (T-1306)', () => {
  test('um link só com espaço sai, e o espaço fica', () => {
    const resultado = HtmlSeguro.criar(
      '<p>SUV e mais<a href="/c/x" rel="noopener"> </a>— no campo</p>',
    )

    expect(resultado.ok && resultado.valor.html).toBe('<p>SUV e mais — no campo</p>')
  })

  test('link vazio ou só com &nbsp; também sai; link com texto fica', () => {
    const resultado = HtmlSeguro.criar(
      '<p><a href="/a"></a><a href="/b">&nbsp;</a><a href="/c">ok</a></p>',
    )

    expect(resultado.ok && resultado.valor.html).toBe('<p>&nbsp;<a href="/c">ok</a></p>')
  })
})

// Contornos da lista branca: o navegador abre tag em `<` + letra, `/`, `!` ou `?`; o que começa
// assim e não é uma tag bem formada é recusado.
describe('HtmlSeguro.criar: contornos', () => {
  test.each([
    ['barra no lugar do espaço', '<svg/onload=alert(1)>'],
    ['barra com atributo de evento', '<img/src=x/onerror=alert(1)>'],
    ['href sem aspas', '<a href=javascript:alert(1)>x</a>'],
    ['atributo sem aspas', '<p onclick=alert(1)>x</p>'],
    ['tag sem fechar o sinal', '<img src=x onerror=alert(1)//'],
    ['> dentro do valor', '<img alt=">" src=x onerror=alert(1)>'],
    ['comentário', '<!--><img src=x onerror=alert(1)>-->'],
    ['segundo href', '<a href="/ok" href="javascript:alert(1)">x</a>'],
    ['barra invertida no href', '<a href="/\\evil.com">x</a>'],
  ])('recusa %s', (_rotulo, html) => {
    expect(aceita(html)).toBe(false)
  })

  test.each(['de 3 < 5 anos', 'pressão <= 32 psi', 'a <- b', '<br/>', '<br />'])(
    'continua aceitando %s',
    (html) => {
      expect(aceita(html)).toBe(true)
    },
  )
})
