import { erroDeContrato, type ErroDeContrato } from './erros'
import { ok, falha, type Result } from './result'

// T-0104 · REQ-01-05 (RNF-06, ADR 0004): só o texto de apoio/HTML que passou pela lista branca.
// Regex, não DOM (roda em node, sem dependência nova): o conteúdo é pequeno e estruturado
// (parágrafos, listas, links), não precisa de um parser completo de HTML.
const TAGS_PADRAO = new Set(['p', 'h2', 'h3', 'ul', 'ol', 'li', 'strong', 'em', 'a', 'br'])
// T-0409: thead, tbody e th entram com a descrição do produto (docs/api/openapi.yaml, Produto.
// descricaoHtml: "tabela (table, thead, tbody, tr, th, td)").
const TAGS_TABELA = new Set(['table', 'thead', 'tbody', 'tr', 'th', 'td'])
// T-1208: `rel` entra com o texto de apoio das lojas (`lojas.json`, `loja-*.json`: links com
// `rel="noopener"`). O contrato restringe as tags, não os atributos; `rel` não executa nada.
const ATRIBUTOS_PERMITIDOS = new Set(['href', 'rel'])

// O navegador abre uma tag (ou comentário) em `<` seguido de letra, `/`, `!` ou `?`. Todo `<` assim
// precisa ser uma tag inteira e bem formada, com os valores entre aspas; o resto é recusado. Procurar
// só as tags que casam deixava passar `<svg/onload=…>`, que o navegador executa e o regex não via.
const REGEX_ABERTURA = /<(?=[a-zA-Z/!?])/g
const REGEX_TAG =
  /<\/?([a-zA-Z][a-zA-Z0-9]*)((?:\s+[a-zA-Z-]+(?:\s*=\s*(?:"[^"<>]*"|'[^'<>]*'))?)*)\s*\/?>/y
const REGEX_ATRIBUTO = /([a-zA-Z-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g

// Barra invertida e caractere de controle são normalizados pelo navegador (`/\x` vira `//x`).
function hrefPermitido(href: string): boolean {
  if (/[\\\u0000-\u001f]/.test(href)) return false
  if (href.startsWith('#')) return true
  if (href.startsWith('/') && !href.startsWith('//')) return true
  return /^(https|mailto|tel):/i.test(href)
}

// T-1306 · REQ-13-05 (WCAG 2.4.4, axe `link-name`): um link sem texto (`<a href="…"> </a>`, que
// veio no texto de SEO do hub) não tem nome acessível — o leitor de tela anuncia só "link". Ele
// sai, e o espaço dentro dele fica, para não colar as palavras vizinhas.
const REGEX_LINK_VAZIO = /<a\b[^>]*>((?:\s|&nbsp;)*)<\/a>/gi

function semLinksVazios(html: string): string {
  return html.replace(REGEX_LINK_VAZIO, (_link, espaco: string) => espaco)
}

export class HtmlSeguro {
  private constructor(readonly html: string) {}

  static criar(html: string, opcoes?: { tabelas?: boolean }): Result<HtmlSeguro, ErroDeContrato> {
    const tagsPermitidas = opcoes?.tabelas ? new Set([...TAGS_PADRAO, ...TAGS_TABELA]) : TAGS_PADRAO

    for (const abertura of html.matchAll(REGEX_ABERTURA)) {
      REGEX_TAG.lastIndex = abertura.index
      const match = REGEX_TAG.exec(html)
      if (!match) {
        return falha(erroDeContrato('HtmlSeguro', 'tag', 'tag malformada'))
      }

      const tag = match[1]!.toLowerCase()
      if (!tagsPermitidas.has(tag)) {
        return falha(erroDeContrato('HtmlSeguro', `tag:${tag}`, `tag não permitida: <${tag}>`))
      }

      for (const atributo of match[2]!.matchAll(REGEX_ATRIBUTO)) {
        const nome = atributo[1]!.toLowerCase()
        if (!ATRIBUTOS_PERMITIDOS.has(nome)) {
          return falha(
            erroDeContrato('HtmlSeguro', `atributo:${nome}`, `atributo não permitido: ${nome}`),
          )
        }

        const valor = atributo[2] ?? atributo[3]
        if (nome === 'href' && valor !== undefined && !hrefPermitido(valor)) {
          return falha(
            erroDeContrato('HtmlSeguro', 'href', `esquema de link não permitido: ${valor}`),
          )
        }
      }
    }

    return ok(new HtmlSeguro(semLinksVazios(html)))
  }
}
