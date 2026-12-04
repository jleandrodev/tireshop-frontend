<script setup lang="ts">
import type { Abertura } from '../../domain/institucional'

// T-1108 · REQ-11-01: a apresentação do Sobre nós — o H1 e os parágrafos da abertura de um lado, o
// vídeo do outro (no celular, o vídeo vem abaixo do texto).
// T-1435 · REQ-14-05: deixa de ser a primeira dobra preta; é uma seção clara, abaixo dos fatos, e
// a capa do vídeo passa a ser `lazy`.
defineProps<{ abertura: Abertura }>()
</script>

<template>
  <section class="ts-secao ts-sobre-hero">
    <div class="ts-container ts-sobre-hero__grade">
      <div class="ts-sobre-hero__texto">
        <h1>{{ abertura.titulo }}</h1>
        <template v-for="(bloco, indice) in abertura.blocos" :key="indice">
          <p v-if="bloco.tipo === 'paragrafo'" v-html="bloco.html.html" />
        </template>
      </div>
      <div v-if="abertura.video" class="ts-sobre-hero__video">
        <VideoInstitucional :video="abertura.video" />
      </div>
    </div>
  </section>
</template>
