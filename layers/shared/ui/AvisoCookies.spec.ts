import { mountSuspended } from '@nuxt/test-utils/runtime'
import { useState } from '#imports'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { useConsentimento } from '../medicao/use-consentimento'
import AvisoCookies from './AvisoCookies.vue'

// T-0212 · REQ-02-14 e T-1707 · REQ-17-01. "No HTML do servidor não aparece" é garantido pelo
// `<ClientOnly>`; o ambiente "nuxt" do Vitest é só de cliente.

const AVISO = '[aria-label="Aviso de cookies"]'

function botao(wrapper: Awaited<ReturnType<typeof mountSuspended>>, texto: string) {
  return wrapper.findAll('button').find((b: { text(): string }) => b.text() === texto)!
}

describe('AvisoCookies', () => {
  beforeEach(() => {
    localStorage.clear()
    // Os componentes montados antes continuam vivos: o estado volta ao início, sem sumir.
    useState('consentimento').value = { escolha: undefined, reaberto: false }
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  test('sem escolha, é uma região com o texto, o link da política e os dois botões', async () => {
    const wrapper = await mountSuspended(AvisoCookies)

    const regiao = wrapper.get(`[role="region"]${AVISO}`)
    expect(regiao.text()).toContain('cookies')
    expect(regiao.get('a').attributes('href')).toBe('/ajuda/privacidade')
    expect(regiao.findAll('button').map((b) => b.text())).toEqual(['Recusar', 'Aceitar'])
  })

  test.each([
    ['Aceitar', true],
    ['Recusar', false],
  ])('"%s" esconde o aviso e grava a escolha', async (texto, medicao) => {
    const wrapper = await mountSuspended(AvisoCookies)

    await botao(wrapper, texto).trigger('click')

    expect(wrapper.find(AVISO).exists()).toBe(false)
    expect(JSON.parse(localStorage.getItem('ts-cookies')!)).toEqual({ v: 2, medicao })
  })

  test('com a escolha gravada, não aparece, e "reabrir" traz a pergunta de volta', async () => {
    localStorage.setItem('ts-cookies', '{"v":2,"medicao":false}')
    const wrapper = await mountSuspended(AvisoCookies)
    expect(wrapper.find(AVISO).exists()).toBe(false)

    useConsentimento().reabrir()
    await wrapper.vm.$nextTick()

    expect(wrapper.find(AVISO).exists()).toBe(true)
  })

  test('o aceite antigo, do "Entendi", volta a perguntar', async () => {
    localStorage.setItem('ts-cookies', '1')

    expect((await mountSuspended(AvisoCookies)).find(AVISO).exists()).toBe(true)
  })

  test('com semAcao, nenhum botão é verde', async () => {
    const wrapper = await mountSuspended(AvisoCookies, { props: { semAcao: true } })

    expect(wrapper.find('.ts-btn--acao').exists()).toBe(false)
  })

  test('com localStorage lançando erro, o aviso aparece, some na escolha e nada quebra', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('localStorage bloqueado')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('localStorage bloqueado')
    })
    const wrapper = await mountSuspended(AvisoCookies)
    expect(wrapper.find(AVISO).exists()).toBe(true)

    await botao(wrapper, 'Aceitar').trigger('click')

    expect(wrapper.find(AVISO).exists()).toBe(false)
  })
})
