<script setup lang="ts">
import { computed } from 'vue'
import type { ArtigoResumo } from '../../domain/artigo'

// T-2008 · REQ-20-05: o mosaico da categoria (1 grande e 2 menores, texto sobre a capa). A capa
// grande é a imagem principal da primeira dobra.
const props = defineProps<{ artigos: readonly ArtigoResumo[]; nome: string }>()

const grande = computed(() => props.artigos[0])
const menores = computed(() => props.artigos.slice(1, 3))
</script>

<template>
  <section v-if="grande" class="ts-blog-mosaico" :aria-label="`Em destaque em ${nome}`">
    <div class="ts-blog-mosaico__grande">
      <CardArtigo :artigo="grande" variante="sobreposta" nivel-titulo="h2" prioridade />
    </div>
    <div v-if="menores.length" class="ts-blog-mosaico__menores">
      <CardArtigo
        v-for="artigo in menores"
        :key="artigo.slug"
        :artigo="artigo"
        variante="sobreposta"
        nivel-titulo="h2"
      />
    </div>
  </section>
</template>
