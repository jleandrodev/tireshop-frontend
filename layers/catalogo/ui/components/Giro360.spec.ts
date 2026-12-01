import { mountSuspended } from '@nuxt/test-utils/runtime'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { umGiro } from '../../domain/__fabricas__/produto'
import Giro360 from './Giro360.vue'

// T-0418 · REQ-04-03 (RT45): o giro anda com o arraste e com as setas; a conta é do domínio.

const NOME = 'Pneu Yokohama G058 CV 235/55 R18 100V'

function montar() {
  return mountSuspended(Giro360, { props: { giro: umGiro(), nome: NOME } })
}

function quadro(numero: number): string {
  return `/img/produtos/360/3016/${String(numero).padStart(2, '0')}.webp`
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Giro360', () => {
  test('renderiza o primeiro quadro, com role="img", tabindex="0" e o rótulo do giro', async () => {
    const wrapper = await montar()

    const giro = wrapper.get('.ts-galeria__360')
    expect(giro.attributes('role')).toBe('img')
    expect(giro.attributes('tabindex')).toBe('0')
    expect(giro.attributes('aria-label')).toBe(`Foto em 360 graus do ${NOME}: arraste para girar`)
    expect(wrapper.get('img').attributes('src')).toBe(quadro(1))
  })

  test('seta direita mostra o quadro 2; seta esquerda no primeiro mostra o último (12)', async () => {
    const wrapper = await montar()
    const giro = wrapper.get('.ts-galeria__360')

    await giro.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.get('img').attributes('src')).toBe(quadro(2))

    await giro.trigger('keydown', { key: 'ArrowLeft' })
    await giro.trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.get('img').attributes('src')).toBe(quadro(12))
  })

  test('outras teclas não giram', async () => {
    const wrapper = await montar()

    await wrapper.get('.ts-galeria__360').trigger('keydown', { key: 'Enter' })

    expect(wrapper.get('img').attributes('src')).toBe(quadro(1))
  })

  test('arrastar 28 px para a direita com o ponteiro avança 2 quadros; soltar encerra o arraste', async () => {
    const wrapper = await montar()
    const giro = wrapper.get('.ts-galeria__360')

    await giro.trigger('pointerdown', { clientX: 100, pointerId: 1 })
    await giro.trigger('pointermove', { clientX: 128, pointerId: 1 })
    expect(wrapper.get('img').attributes('src')).toBe(quadro(3))

    await giro.trigger('pointerup', { clientX: 128, pointerId: 1 })
    await giro.trigger('pointermove', { clientX: 200, pointerId: 1 })
    expect(wrapper.get('img').attributes('src')).toBe(quadro(3))
  })

  test('ao montar no cliente, pré-carrega os 12 quadros; no HTML, só um quadro entra', async () => {
    const carregados: string[] = []
    vi.stubGlobal(
      'Image',
      class {
        set src(valor: string) {
          carregados.push(valor)
        }
      },
    )

    const wrapper = await montar()

    expect(carregados).toHaveLength(12)
    expect(carregados[11]).toBe(quadro(12))
    expect(wrapper.findAll('img')).toHaveLength(1)
  })

  test('mostra a dica "Arraste para girar"', async () => {
    const wrapper = await montar()

    expect(wrapper.get('.ts-galeria__dica').text()).toBe('Arraste para girar')
  })

  test('a imagem tem width 480 e height 320 (sem salto de layout ao trocar de quadro)', async () => {
    const wrapper = await montar()

    const imagem = wrapper.get('img')
    expect(imagem.attributes('width')).toBe('480')
    expect(imagem.attributes('height')).toBe('320')
  })

  test('oculto, ganha a classe que o esconde', async () => {
    const wrapper = await mountSuspended(Giro360, {
      props: { giro: umGiro(), nome: NOME, oculto: true },
    })

    expect(wrapper.get('.ts-galeria__360').classes()).toContain('ts-galeria__360--oculta')
  })
})
