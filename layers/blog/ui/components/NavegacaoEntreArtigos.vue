<script setup lang="ts">
import { useId } from 'vue'
import type { ArtigoResumo } from '../../domain/artigo'

// T-2009 · REQ-20-06: o fim do artigo ("anterior/seguinte" na referência). O contrato não diz quem
// vem antes ou depois; a navegação usa os relacionados que a API manda: "Leia também", até 2.
defineProps<{ artigos: readonly ArtigoResumo[] }>()

const idTitulo = useId()
</script>

<template>
  <nav v-if="artigos.length" class="ts-blog-secao ts-blog-navegacao" :aria-labelledby="idTitulo">
    <h2 :id="idTitulo" class="ts-blog__subtitulo">Leia também</h2>
    <ul class="ts-blog-navegacao__lista">
      <li v-for="artigo in artigos.slice(0, 2)" :key="artigo.slug">
        <CardArtigo :artigo="artigo" variante="sobreposta" />
      </li>
    </ul>
  </nav>
</template>
