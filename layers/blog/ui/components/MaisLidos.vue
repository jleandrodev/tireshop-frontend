<script setup lang="ts">
import { useId } from 'vue'
import { rotas } from '#layers/shared'
import type { ArtigoResumo } from '../../domain/artigo'

// T-1615 · REQ-16-01 (wireframe P30, coluna lateral).
defineProps<{ artigos: readonly ArtigoResumo[] }>()

const idTitulo = useId()
</script>

<template>
  <section v-if="artigos.length" class="ts-blog-lidos" :aria-labelledby="idTitulo">
    <h2 :id="idTitulo" class="ts-blog__subtitulo">Mais lidos</h2>
    <ol>
      <li v-for="artigo in artigos" :key="artigo.slug">
        <NuxtLink :to="rotas.blogArtigo(artigo.slug)">{{ artigo.titulo }}</NuxtLink>
      </li>
    </ol>
  </section>
</template>
