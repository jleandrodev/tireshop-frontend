<script setup lang="ts">
import { computed, useId } from 'vue'
import type { ArtigoResumo } from '../../domain/artigo'

// T-2006 · REQ-20-04: o bloco "Em destaque" da referência, com os mais lidos da API: o primeiro
// grande, com o texto sobre a capa, e até 4 compactos ao lado.
const props = withDefaults(defineProps<{ artigos: readonly ArtigoResumo[]; titulo?: string }>(), {
  titulo: 'Mais lidos',
})

const principal = computed(() => props.artigos[0])
const lista = computed(() => props.artigos.slice(1, 5))
const idTitulo = useId()
</script>

<template>
  <section v-if="principal" class="ts-blog-secao ts-blog-destaques" :aria-labelledby="idTitulo">
    <h2 :id="idTitulo" class="ts-blog__subtitulo">{{ titulo }}</h2>
    <div class="ts-blog-destaques__grade">
      <CardArtigo :artigo="principal" variante="sobreposta" />
      <ol v-if="lista.length" class="ts-blog-destaques__lista">
        <li v-for="artigo in lista" :key="artigo.slug">
          <CardArtigo :artigo="artigo" variante="compacta" />
        </li>
      </ol>
    </div>
  </section>
</template>
