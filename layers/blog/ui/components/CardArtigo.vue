<script setup lang="ts">
import { formatarDataCurta, rotas } from '#layers/shared'
import type { ArtigoResumo } from '../../domain/artigo'

// T-1615 · REQ-16-01, REQ-16-02, REQ-16-04 (wireframe P27, C11): o card de um artigo. O link do
// título cobre o card; categoria e autor continuam clicáveis por cima. A capa é decorativa (o
// título está ao lado).
withDefaults(
  defineProps<{
    artigo: ArtigoResumo
    nivelTitulo?: 'h2' | 'h3'
    destaque?: boolean
  }>(),
  { nivelTitulo: 'h3', destaque: false },
)
</script>

<template>
  <article class="ts-blog-card" :class="{ 'ts-blog-card--destaque': destaque }">
    <img
      class="ts-blog-card__capa"
      :src="artigo.imagem.src"
      :width="artigo.imagem.largura"
      :height="artigo.imagem.altura"
      alt=""
      :loading="destaque ? undefined : 'lazy'"
      :fetchpriority="destaque ? 'high' : undefined"
    />
    <div class="ts-blog-card__texto">
      <NuxtLink class="ts-blog-card__categoria" :to="rotas.blogCategoria(artigo.categoria.slug)">
        {{ artigo.categoria.nome }}
      </NuxtLink>
      <component :is="nivelTitulo" class="ts-blog-card__titulo">
        <NuxtLink :to="rotas.blogArtigo(artigo.slug)">{{ artigo.titulo }}</NuxtLink>
      </component>
      <p class="ts-blog-card__resumo">{{ artigo.resumo }}</p>
      <p class="ts-blog-card__assinatura">
        Por
        <NuxtLink :to="rotas.blogAutor(artigo.autor.slug)">{{ artigo.autor.nome }}</NuxtLink>
        <span aria-hidden="true">·</span>
        <time :datetime="artigo.publicadoEm">{{ formatarDataCurta(artigo.publicadoEm) }}</time>
      </p>
    </div>
  </article>
</template>
