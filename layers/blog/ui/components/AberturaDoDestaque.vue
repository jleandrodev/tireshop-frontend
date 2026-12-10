<script setup lang="ts">
import { formatarData, rotas } from '#layers/shared'
import type { ArtigoResumo } from '../../domain/artigo'

// T-2006 · REQ-20-04: a abertura da home do blog (o "hero" da referência): a capa do destaque à
// esquerda e o painel preto com categoria, título, resumo, autor, data e "Ler artigo". O título é
// um parágrafo, não um título: o H1 da página vem logo abaixo e é o primeiro da hierarquia.
defineProps<{ artigo: ArtigoResumo }>()
</script>

<template>
  <section class="ts-blog-abertura" aria-label="Artigo em destaque">
    <article class="ts-blog-abertura__grade">
      <img
        class="ts-blog-abertura__capa"
        :src="artigo.imagem.src"
        :width="artigo.imagem.largura"
        :height="artigo.imagem.altura"
        alt=""
        fetchpriority="high"
      />
      <div class="ts-blog-abertura__painel">
        <NuxtLink class="ts-blog-selo" :to="rotas.blogCategoria(artigo.categoria.slug)">{{
          artigo.categoria.nome
        }}</NuxtLink>
        <p class="ts-blog-abertura__titulo">
          <NuxtLink :to="rotas.blogArtigo(artigo.slug)">{{ artigo.titulo }}</NuxtLink>
        </p>
        <p class="ts-blog-abertura__resumo">{{ artigo.resumo }}</p>
        <p class="ts-blog-abertura__meta">
          <span>
            <Icone nome="user" />
            <NuxtLink :to="rotas.blogAutor(artigo.autor.slug)">{{ artigo.autor.nome }}</NuxtLink>
          </span>
          <span>
            <time :datetime="artigo.publicadoEm">{{
              formatarData(artigo.publicadoEm, { ano: true })
            }}</time>
          </span>
        </p>
        <NuxtLink
          class="ts-btn ts-btn--brand ts-blog-abertura__botao"
          :to="rotas.blogArtigo(artigo.slug)"
          :aria-label="`Ler artigo: ${artigo.titulo}`"
        >
          Ler artigo <Icone nome="chevron-right" />
        </NuxtLink>
      </div>
    </article>
  </section>
</template>
