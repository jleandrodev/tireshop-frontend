<script setup lang="ts">
// T-0708 · REQ-07-01: as 5 estrelas do protótipo (`ts-estrelas`, cor do token). Com `rotulo`, são
// uma imagem com nome ("5 de 5 estrelas", a nota de uma avaliação); sem, são decorativas (a nota
// geral já está em texto ao lado).
defineProps<{ cheias: number; rotulo?: string }>()
</script>

<template>
  <span v-if="rotulo" class="ts-estrelas" role="img" :aria-label="rotulo">
    <Icone
      v-for="estrela in 5"
      :key="estrela"
      nome="star-cheia"
      :class="{ 'ts-estrela--vazia': estrela > cheias }"
    />
  </span>
  <span v-else class="ts-estrelas" aria-hidden="true">
    <Icone
      v-for="estrela in 5"
      :key="estrela"
      nome="star-cheia"
      :class="{ 'ts-estrela--vazia': estrela > cheias }"
    />
  </span>
</template>
