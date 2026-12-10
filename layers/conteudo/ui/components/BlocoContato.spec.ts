import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { umaNavegacao } from '../../domain/__fabricas__/navegacao'
import { CONTATO_DE_TROCAS, umHtml } from '../../domain/__fabricas__/politica'
import BlocoContato from './BlocoContato.vue'

// T-1011 · REQ-10-08: o bloco de contato fecha a página com o texto e os canais.

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

function montar(
  contato = umaNavegacao().contato as ReturnType<typeof umaNavegacao>['contato'] | null,
) {
  return mountSuspended(BlocoContato, {
    props: { texto: umHtml(CONTATO_DE_TROCAS), contato },
  })
}

describe('BlocoContato', () => {
  test('mostra o título "Precisa falar com a gente?" em h2', async () => {
    expect((await montar()).get('h2').text()).toBe('Precisa falar com a gente?')
  })

  // T-2108: a landing page troca o título.
  test('com titulo, o h2 é o recebido', async () => {
    const wrapper = await mountSuspended(BlocoContato, {
      props: { texto: umHtml(CONTATO_DE_TROCAS), contato: null, titulo: 'Ficou com dúvida?' },
    })

    expect(wrapper.get('h2').text()).toBe('Ficou com dúvida?')
  })

  test('mostra o texto recebido como parágrafo', async () => {
    expect((await montar()).get('p').text()).toBe(CONTATO_DE_TROCAS)
  })

  test('o botão "WhatsApp (41) 3317-2251" aponta para https://wa.me/554133172251', async () => {
    const link = (await montar()).get('a.ts-btn--whatsapp')

    expect(texto(link.text())).toBe('WhatsApp (41) 3317-2251')
    expect(link.attributes('href')).toBe('https://wa.me/554133172251')
    expect(link.classes()).not.toContain('ts-btn--acao')
  })

  test('o botão "contato@tireshop.com.br" aponta para mailto:contato@tireshop.com.br', async () => {
    const link = (await montar()).get('a.ts-btn--outline')

    expect(texto(link.text())).toBe('contato@tireshop.com.br')
    expect(link.attributes('href')).toBe('mailto:contato@tireshop.com.br')
  })

  test('sem os dados de contato (navegação indisponível), mostra só o texto, sem botões', async () => {
    const wrapper = await montar(null)

    expect(wrapper.get('p').text()).toBe(CONTATO_DE_TROCAS)
    expect(wrapper.findAll('a')).toHaveLength(0)
  })

  test('a seção tem nome acessível pelo título (aria-labelledby)', async () => {
    const wrapper = await montar()

    const idDoTitulo = wrapper.get('section').attributes('aria-labelledby')
    expect(idDoTitulo).toBeTruthy()
    expect(wrapper.get('h2').attributes('id')).toBe(idDoTitulo)
  })
})
