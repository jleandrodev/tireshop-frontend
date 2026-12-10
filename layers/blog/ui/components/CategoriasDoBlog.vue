<script setup lang="ts">
import { useId } from 'vue'
import { rotas } from '#layers/shared'
import type { CategoriaResumida } from '../../domain/artigo'

// T-1615 · REQ-16-01, REQ-16-02 (wireframe P27, bloco "Temas"): a entrada por tema.
// T-2005 · REQ-20-03, REQ-20-05: virou a lista da barra lateral, com a contagem quando a API a
// manda (`total`, proposta P4) e a categoria atual marcada.
defineProps<{
  categorias: readonly CategoriaResumida[]
  titulo?: string
  atual?: string
}>()

const idTitulo = useId()
</script>

<template>
  <nav
    v-if="categorias.length"
    class="ts-blog-bloco ts-blog-categorias"
    :aria-labelledby="idTitulo"
  >
    <h2 :id="idTitulo" class="ts-blog-bloco__titulo">{{ titulo ?? 'Categorias' }}</h2>
    <ul>
      <li v-for="categoria in categorias" :key="categoria.slug">
        <NuxtLink
          class="ts-blog-categorias__link"
          :to="rotas.blogCategoria(categoria.slug)"
          :aria-current="categoria.slug === atual ? 'page' : undefined"
        >
          <span
            >{{ categoria.nome
            }}<span v-if="categoria.total !== undefined" class="ts-sr-only">, </span></span
          >
          <span v-if="categoria.total !== undefined" class="ts-blog-contagem">
            {{ categoria.total
            }}<span class="ts-sr-only">{{ categoria.total === 1 ? ' artigo' : ' artigos' }}</span>
          </span>
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>
