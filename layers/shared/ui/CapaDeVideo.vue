<script setup lang="ts">
import { nextTick, ref } from 'vue'
import type { Imagem } from '../domain/imagem'

// T-0117 · REQ-01-18 (RNF-03): nenhum pedido ao YouTube antes do toque. A capa é um link real
// (funciona sem JavaScript); o clique com JS cancela a navegação e troca pelo iframe no lugar.
// T-1106 (módulo 11): `carregamento` — a capa da primeira dobra (o hero do Sobre nós) não leva
// `loading="lazy"`; o iframe leva `referrerpolicy` (spec 11, seção 6).
withDefaults(
  defineProps<{
    idDoVideo: string
    titulo: string
    capa: Imagem
    carregamento?: 'lazy' | 'eager'
  }>(),
  { carregamento: 'lazy' },
)

const tocado = ref(false)
const iframeRef = ref<HTMLIFrameElement>()

async function aoTocar(evento: MouseEvent): Promise<void> {
  evento.preventDefault()
  tocado.value = true
  await nextTick()
  iframeRef.value?.focus()
}
</script>

<template>
  <a
    v-if="!tocado"
    class="ts-video__capa"
    :href="`https://www.youtube.com/watch?v=${idDoVideo}`"
    target="_blank"
    rel="noopener"
    :aria-label="`Assistir: ${titulo}`"
    @click="aoTocar"
  >
    <img
      :src="capa.src"
      :width="capa.largura"
      :height="capa.altura"
      :alt="capa.alt"
      :loading="carregamento"
      :fetchpriority="carregamento === 'eager' ? 'high' : undefined"
    />
    <span class="ts-video__play" aria-hidden="true"
      ><svg><use href="#i-play" /></svg
    ></span>
  </a>
  <iframe
    v-else
    ref="iframeRef"
    class="ts-video__quadro"
    :src="`https://www.youtube-nocookie.com/embed/${idDoVideo}`"
    :title="titulo"
    allowfullscreen
    referrerpolicy="strict-origin-when-cross-origin"
  />
</template>
