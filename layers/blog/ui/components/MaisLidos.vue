<script setup lang="ts">
import { useId } from 'vue'
import type { ArtigoResumo } from '../../domain/artigo'

// T-1615 · REQ-16-01 (wireframe P30, coluna lateral).
// T-2005 · REQ-20-04, REQ-20-06: na barra lateral, com miniatura (card compacto). O título muda
// conforme o uso: "Mais lidos" na home, "Posts relacionados" no artigo.
withDefaults(defineProps<{ artigos: readonly ArtigoResumo[]; titulo?: string }>(), {
  titulo: 'Mais lidos',
})

const idTitulo = useId()
</script>

<template>
  <section v-if="artigos.length" class="ts-blog-bloco ts-blog-lidos" :aria-labelledby="idTitulo">
    <h2 :id="idTitulo" class="ts-blog-bloco__titulo">{{ titulo }}</h2>
    <ol>
      <li v-for="artigo in artigos" :key="artigo.slug">
        <CardArtigo :artigo="artigo" variante="compacta" />
      </li>
    </ol>
  </section>
</template>
