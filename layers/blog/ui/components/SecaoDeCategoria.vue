<script setup lang="ts">
import { useId } from 'vue'
import { rotas } from '#layers/shared'
import type { ArtigoResumo, CategoriaResumida } from '../../domain/artigo'

// T-2006 · REQ-20-04: uma seção por categoria na home (na referência, "Construção" e
// "Acabamentos"): o nome, "Ver todos" e os 3 artigos mais novos dela.
const props = defineProps<{ categoria: CategoriaResumida; artigos: readonly ArtigoResumo[] }>()

const idTitulo = useId()
</script>

<template>
  <section
    v-if="artigos.length"
    class="ts-blog-secao ts-blog-por-categoria"
    :aria-labelledby="idTitulo"
  >
    <div class="ts-blog-secao__cabeca">
      <h2 :id="idTitulo" class="ts-blog__subtitulo">{{ props.categoria.nome }}</h2>
      <NuxtLink class="ts-blog-ver-todos" :to="rotas.blogCategoria(props.categoria.slug)">
        Ver todos<span class="ts-sr-only"> os artigos de {{ props.categoria.nome }}</span>
        <Icone nome="chevron-right" />
      </NuxtLink>
    </div>
    <ul class="ts-blog-grade">
      <li v-for="artigo in artigos.slice(0, 3)" :key="artigo.slug">
        <CardArtigo :artigo="artigo" />
      </li>
    </ul>
  </section>
</template>
