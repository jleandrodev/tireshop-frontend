<script setup lang="ts">
import type { Abertura } from '../../domain/institucional'

// T-1108 · REQ-11-01: o hero preto do Sobre nós — o H1 e os parágrafos da abertura de um lado, o
// vídeo do outro (no celular, o vídeo vem abaixo do texto). A capa do hero não é `lazy` (primeira
// dobra do celular).
defineProps<{ abertura: Abertura }>()
</script>

<template>
  <header class="ts-sobre-hero">
    <div class="ts-container ts-sobre-hero__grade">
      <div class="ts-sobre-hero__texto">
        <h1>{{ abertura.titulo }}</h1>
        <template v-for="(bloco, indice) in abertura.blocos" :key="indice">
          <p v-if="bloco.tipo === 'paragrafo'" v-html="bloco.html.html" />
        </template>
      </div>
      <div v-if="abertura.video" class="ts-sobre-hero__video">
        <VideoInstitucional :video="abertura.video" prioritaria />
      </div>
    </div>
  </header>
</template>
