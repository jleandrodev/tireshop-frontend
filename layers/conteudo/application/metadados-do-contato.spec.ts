import { describe, expect, test } from 'vitest'
import { HtmlSeguro } from '#layers/shared'
import { metadadosDoContato } from './metadados-do-contato'

// T-1449 · REQ-14-18.
const ORIGEM = 'https://www.tireshop.com.br'

function tipos(blocos: readonly unknown[]): string[] {
  return blocos.map((bloco) => (bloco as { '@type': string })['@type'])
}

describe('metadadosDoContato', () => {
  test('é indexável, com canônica /contato e migalhas', () => {
    const { metadados, migalhas } = metadadosDoContato([], ORIGEM)

    expect(metadados.canonica).toBe(`${ORIGEM}/contato`)
    expect(metadados.robots).toBe('index, follow')
    expect(tipos(metadados.jsonLd)).toEqual(['BreadcrumbList'])
    expect(migalhas).toEqual([{ rotulo: 'Contato', href: null }])
  })

  test('com perguntas, emite FAQPage', () => {
    const resposta = HtmlSeguro.criar('<p>Sim.</p>')
    if (!resposta.ok) throw new Error('html de prova inválido')

    const { metadados } = metadadosDoContato(
      [{ pergunta: 'Tem loja física?', resposta: resposta.valor }],
      ORIGEM,
    )

    expect(tipos(metadados.jsonLd)).toEqual(['BreadcrumbList', 'FAQPage'])
  })
})
