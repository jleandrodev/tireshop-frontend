<script setup lang="ts">
import { useId } from 'vue'
import { rotas } from '#layers/shared'
import type { CategoriaResumida } from '../../domain/artigo'

// T-1615 · REQ-16-01, REQ-16-02 (wireframe P27, bloco "Temas"): a entrada por tema.
defineProps<{
  categorias: readonly CategoriaResumida[]
  titulo?: string
  atual?: string
}>()

const idTitulo = useId()
</script>

<template>
  <nav v-if="categorias.length" class="ts-blog-temas" :aria-labelledby="idTitulo">
    <h2 :id="idTitulo" class="ts-blog__subtitulo">{{ titulo ?? 'Temas' }}</h2>
    <ul>
      <li v-for="categoria in categorias" :key="categoria.slug">
        <NuxtLink
          class="ts-blog-tema"
          :to="rotas.blogCategoria(categoria.slug)"
          :aria-current="categoria.slug === atual ? 'page' : undefined"
        >
          {{ categoria.nome }}
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>
