import { describe, expect, test } from 'vitest'
import { criarMedidorDoDataLayer, type JanelaComDataLayer } from './data-layer'

// T-1705 · REQ-17-02, REQ-17-03

const comoLista = (entrada: unknown) => Array.from(entrada as ArrayLike<unknown>)

describe('medidor do dataLayer', () => {
  test('começa negando os quatro sinais, e o aceite atualiza', () => {
    const janela: JanelaComDataLayer = {}

    criarMedidorDoDataLayer(janela).consentir('aceito')

    expect(janela.dataLayer!.map(comoLista)).toEqual([
      [
        'consent',
        'default',
        {
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied',
          analytics_storage: 'denied',
        },
      ],
      ['consent', 'update', expect.objectContaining({ analytics_storage: 'granted' })],
    ])
  })

  test('a recusa nega de novo, e o dataLayer que já existe é mantido', () => {
    const janela: JanelaComDataLayer = { dataLayer: [{ a: 1 }] }

    criarMedidorDoDataLayer(janela).consentir('recusado')

    expect(janela.dataLayer![0]).toEqual({ a: 1 })
    expect(comoLista(janela.dataLayer!.at(-1))[2]).toMatchObject({ ad_storage: 'denied' })
  })

  test('evento de comércio limpa o anterior; os outros não', () => {
    const janela: JanelaComDataLayer = {}
    const medidor = criarMedidorDoDataLayer(janela)

    medidor.registrar({ nome: 'view_item', ecommerce: { currency: 'BRL', value: 1, items: [] } })
    medidor.registrar({ nome: 'search', search_term: '225 45 17' })

    expect(janela.dataLayer!.slice(1)).toEqual([
      { ecommerce: null },
      { event: 'view_item', ecommerce: { currency: 'BRL', value: 1, items: [] } },
      { event: 'search', search_term: '225 45 17' },
    ])
  })
})
