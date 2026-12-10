<script setup lang="ts">
import { useId } from 'vue'
import { rotas } from '#layers/shared'
import type { CategoriaResumida } from '../../domain/artigo'

// T-2006 · REQ-20-04, REQ-20-08: "Explore por categoria", um ícone por categoria. O ícone é
// decorativo (o nome está embaixo); categoria nova, que o mapa não conhece, usa o ícone de texto.
// No celular a fileira rola na horizontal.
defineProps<{ categorias: readonly CategoriaResumida[] }>()

const ICONES: Readonly<Record<string, string>> = {
  automobilismo: 'mdi-flag-checkered',
  automotivo: 'car',
  curiosidades: 'info',
  dicas: 'lampada',
  'informacoes-tecnicas': 'ruler',
  pneus: 'pneu',
}

const iconeDa = (slug: string) => ICONES[slug] ?? 'file-text'
const idTitulo = useId()
</script>

<template>
  <nav v-if="categorias.length" class="ts-blog-secao ts-blog-icones" :aria-labelledby="idTitulo">
    <h2 :id="idTitulo" class="ts-blog__subtitulo">Explore por categoria</h2>
    <ul class="ts-blog-icones__lista">
      <li v-for="categoria in categorias" :key="categoria.slug">
        <NuxtLink class="ts-blog-icones__link" :to="rotas.blogCategoria(categoria.slug)">
          <span class="ts-blog-icones__circulo" :data-icone="iconeDa(categoria.slug)">
            <Icone :nome="iconeDa(categoria.slug)" />
          </span>
          <span>{{ categoria.nome }}</span>
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>
