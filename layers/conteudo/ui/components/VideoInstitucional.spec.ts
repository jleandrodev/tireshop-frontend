import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, test } from 'vitest'
import { umBlocoDeVideo, umVideo } from '../../domain/__fabricas__/institucional'
import { umBloco } from '../../domain/__fabricas__/politica'
import BlocosDeTexto from './BlocosDeTexto.vue'
import VideoInstitucional from './VideoInstitucional.vue'

// T-1106 · REQ-11-04: a capa com legenda; o player só carrega ao tocar.

const TITULO = 'TireShop - A evolução nos conecta com você!'

function texto(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

describe('VideoInstitucional', () => {
  test('antes do toque, mostra a capa do vídeo NUM0AGJL3dU e nenhum iframe', async () => {
    const wrapper = await mountSuspended(VideoInstitucional, { props: { video: umVideo() } })

    expect(wrapper.get('figure.ts-video img').attributes('src')).toBe(
      '/img/institucional/video-NUM0AGJL3dU.webp',
    )
    expect(wrapper.find('iframe').exists()).toBe(false)
  })

  test('a capa é um link para o YouTube, com nome acessível que contém o título', async () => {
    const wrapper = await mountSuspended(VideoInstitucional, { props: { video: umVideo() } })

    const capa = wrapper.get('a.ts-video__capa')
    expect(capa.attributes('href')).toBe('https://www.youtube.com/watch?v=NUM0AGJL3dU')
    expect(capa.attributes('aria-label')).toContain(TITULO)
  })

  test('a legenda mostra "título · canal"; sem canal, só o título', async () => {
    const comCanal = await mountSuspended(VideoInstitucional, { props: { video: umVideo() } })
    const semCanal = await mountSuspended(VideoInstitucional, {
      props: { video: umVideo({ canal: null }) },
    })

    expect(texto(comCanal.get('figcaption').text())).toBe(`${TITULO} · Canal da TireShop`)
    expect(texto(semCanal.get('figcaption').text())).toBe(TITULO)
  })

  test('ao tocar, aparece o iframe de youtube-nocookie com title igual ao título, e o foco vai para ele', async () => {
    const wrapper = await mountSuspended(VideoInstitucional, {
      props: { video: umVideo() },
      attachTo: document.body,
    })

    await wrapper.get('a.ts-video__capa').trigger('click')

    const iframe = wrapper.get('iframe')
    expect(iframe.attributes('src')).toBe('https://www.youtube-nocookie.com/embed/NUM0AGJL3dU')
    expect(iframe.attributes('title')).toBe(TITULO)
    expect(iframe.attributes('referrerpolicy')).toBe('strict-origin-when-cross-origin')
    expect(iframe.attributes('allowfullscreen')).toBeDefined()
    expect(document.activeElement).toBe(iframe.element)
    wrapper.unmount()
  })

  test('a imagem da capa tem width="960", height="540" e alt=""; lazy, salvo a prioritária', async () => {
    const comum = await mountSuspended(VideoInstitucional, { props: { video: umVideo() } })
    const prioritaria = await mountSuspended(VideoInstitucional, {
      props: { video: umVideo(), prioritaria: true },
    })

    expect(comum.get('img').attributes()).toMatchObject({
      width: '960',
      height: '540',
      alt: '',
      loading: 'lazy',
    })
    expect(prioritaria.get('img').attributes('loading')).toBe('eager')
  })

  test('BlocosDeTexto renderiza o bloco video com este componente', async () => {
    const wrapper = await mountSuspended(BlocosDeTexto, {
      props: { blocos: [umBloco.paragrafo('Antes.'), umBlocoDeVideo()] },
    })

    expect(wrapper.findComponent(VideoInstitucional).exists()).toBe(true)
    expect(wrapper.get('figure.ts-video a').attributes('href')).toBe(
      'https://www.youtube.com/watch?v=NUM0AGJL3dU',
    )
  })
})
