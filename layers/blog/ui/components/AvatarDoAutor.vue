<script setup lang="ts">
import { iniciaisDoAutor, type AutorResumo } from '../../domain/autor'

// T-1615 · REQ-16-03, REQ-16-04: a foto do autor ou, sem foto, as iniciais. Decorativo: o nome
// está sempre ao lado.
defineProps<{ autor: AutorResumo }>()
</script>

<template>
  <img
    v-if="autor.foto"
    class="ts-blog-avatar"
    :src="autor.foto.src"
    :width="autor.foto.largura"
    :height="autor.foto.altura"
    alt=""
    loading="lazy"
  />
  <span v-else class="ts-blog-avatar" aria-hidden="true">{{ iniciaisDoAutor(autor.nome) }}</span>
</template>
