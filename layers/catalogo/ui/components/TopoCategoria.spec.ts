import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { Slug } from '#layers/shared'
import type { Categoria } from '../../domain/categoria'
import TopoCategoria from './TopoCategoria.vue'

// T-1432 · REQ-14-02: o topo da categoria.

function categoria(): Categoria {
  const slug = Slug.de('pneus-para-carros')
  if (!slug.ok) throw new Error('slug de prova inválido')
  return {
    slug: slug.valor,
    tipo: 'departamento',
    titulo: 'Pneus para carros',
    migalhas: [],
    seo: { titulo: 't', descricao: 'd' },
    faq: [],
  }
}

const texto = (valor: string) => valor.replace(/\s+/g, ' ').trim()

describe('TopoCategoria', () => {
  test('com o ícone do departamento, ele aparece ao lado do H1', async () => {
    const wrapper = await mountSuspended(TopoCategoria, {
      props: {
        categoria: categoria(),
        total: 26,
        pagina: 1,
        totalPaginas: 3,
        icone: 'mdi-car-side',
      },
    })

    expect(wrapper.get('.ts-categoria__cabeca .ts-categoria__icone use').attributes('href')).toBe(
      '#i-mdi-car-side',
    )
    expect(texto(wrapper.get('.ts-categoria__contagem').text())).toBe('26 pneus · página 1 de 3')
  })

  test('com uma página só, a contagem não fala em página; sem departamento, sem ícone', async () => {
    const wrapper = await mountSuspended(TopoCategoria, {
      props: { categoria: categoria(), total: 8, pagina: 1, totalPaginas: 1 },
    })

    expect(texto(wrapper.get('.ts-categoria__contagem').text())).toBe('8 pneus')
    expect(wrapper.find('.ts-categoria__icone').exists()).toBe(false)
  })
})
