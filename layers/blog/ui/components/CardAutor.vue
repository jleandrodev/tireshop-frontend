<script setup lang="ts">
import { rotas } from '#layers/shared'
import type { Autor } from '../../domain/autor'

// T-1615 · REQ-16-03, REQ-16-04 (wireframe P30, caixa do autor; P31, perfil). `perfil` é a versão
// do topo da página do autor, com o H1; sem ela, é a caixa que leva à página.
withDefaults(defineProps<{ autor: Autor; perfil?: boolean; nivelTitulo?: 'h1' | 'h2' | 'h3' }>(), {
  perfil: false,
  nivelTitulo: 'h2',
})

const contagem = (total: number) =>
  total === 1 ? '1 artigo publicado' : `${total} artigos publicados`
</script>

<template>
  <div class="ts-blog-autor" :class="{ 'ts-blog-autor--perfil': perfil }">
    <AvatarDoAutor :autor="autor" />
    <div class="ts-blog-autor__texto">
      <component :is="nivelTitulo" class="ts-blog-autor__nome">
        <template v-if="perfil">{{ autor.nome }}</template>
        <NuxtLink v-else :to="rotas.blogAutor(autor.slug)" rel="author">{{ autor.nome }}</NuxtLink>
      </component>
      <p v-if="autor.credencial" class="ts-blog-autor__credencial">{{ autor.credencial }}</p>
      <p v-if="autor.bio">{{ autor.bio }}</p>
      <p v-if="perfil">{{ contagem(autor.totalDeArtigos) }}</p>
      <NuxtLink v-else class="ts-link" :to="rotas.blogAutor(autor.slug)">
        Ver todos os artigos de {{ autor.nome }}
      </NuxtLink>
    </div>
  </div>
</template>
