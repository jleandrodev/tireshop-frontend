import { describe, expect, test } from 'vitest'
import { cabecaDaPagina, serializarJsonLd } from './cabeca'
import type { Metadados } from './metadados'

// T-1302 · REQ-13-02, REQ-13-01: o `<head>` de toda página sai de `cabecaDaPagina`.

const metadados: Metadados = {
  titulo: 'Pneus para carros | TireShop',
  descricao: 'Pneus para carros com entrega para todo o Brasil.',
  canonica: 'https://www.tireshop.com.br/c/pneus-para-carros',
  robots: 'index, follow',
  jsonLd: [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [] }],
}

describe('cabecaDaPagina', () => {
  test('em produção (indexavel), repassa título, descrição, canônica e robots da página', () => {
    const cabeca = cabecaDaPagina(metadados, { indexavel: true, tituloPadrao: 'TireShop' })

    expect(cabeca).toMatchObject({
      titulo: metadados.titulo,
      descricao: metadados.descricao,
      canonica: metadados.canonica,
      robots: 'index, follow',
    })
    expect(cabeca.jsonLd.map((bloco) => JSON.parse(bloco))).toEqual(metadados.jsonLd)
  })

  test('fora de produção, o robots é "noindex, nofollow" (nenhuma página decide isso sozinha)', () => {
    const cabeca = cabecaDaPagina(metadados, { indexavel: false, tituloPadrao: 'TireShop' })

    expect(cabeca.robots).toBe('noindex, nofollow')
    expect(cabeca.canonica).toBe(metadados.canonica)
  })

  test('sem metadados: título padrão, sem canônica, sem JSON-LD e sem indexar', () => {
    const cabeca = cabecaDaPagina(null, { indexavel: true, tituloPadrao: 'Página não encontrada' })

    expect(cabeca).toEqual({
      titulo: 'Página não encontrada',
      descricao: undefined,
      robots: 'noindex, follow',
      canonica: undefined,
      jsonLd: [],
    })
  })
})

describe('serializarJsonLd', () => {
  test('um "</script>" vindo da API não fecha o bloco, e o JSON lido de volta é o mesmo', () => {
    const bloco = { '@type': 'FAQPage', texto: 'a</script><script>alert(1)</script>' }
    const texto = serializarJsonLd(bloco)

    expect(texto).not.toContain('<')
    expect(JSON.parse(texto)).toEqual(bloco)
  })
})
