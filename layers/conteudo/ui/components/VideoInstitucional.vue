<script setup lang="ts">
import type { Video } from '../../domain/bloco-de-texto'

// T-1106 · REQ-11-04 (ADR 0012, RNF-03): o bloco de vídeo do Sobre nós — a `CapaDeVideo` do
// kernel (link para o YouTube sem JavaScript; o `iframe` de youtube-nocookie só nasce ao tocar,
// com o foco nele) dentro de um `figure`, com a legenda "título · canal". `prioritaria`: a capa
// está na primeira dobra (o hero) e não leva `loading="lazy"`.
defineProps<{ video: Video; prioritaria?: boolean }>()
</script>

<template>
  <figure class="ts-video">
    <CapaDeVideo
      :id-do-video="video.id"
      :titulo="video.titulo"
      :capa="video.capa"
      :carregamento="prioritaria ? 'eager' : 'lazy'"
    />
    <figcaption>
      {{ video.titulo }}<template v-if="video.canal"> · {{ video.canal }}</template>
    </figcaption>
  </figure>
</template>
