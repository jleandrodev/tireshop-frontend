<script setup lang="ts">
import { formatarData, rotas } from '#layers/shared'
import { minutosDeLeitura } from '../../domain/texto-do-artigo'
import type { Artigo } from '../../domain/artigo'

// T-2009 · REQ-20-06 (REQ-16-03): a abertura dividida do artigo: a capa à esquerda e o painel
// preto com a categoria, o H1, o resumo do card (ou a linha de apoio), o autor, as datas, o tempo
// de leitura e a nota. No celular, empilha.
defineProps<{ artigo: Artigo; media?: { media: number | null; total: number } | null }>()
</script>

<template>
  <header class="ts-blog-abertura ts-blog-abertura--artigo">
    <div class="ts-blog-abertura__grade">
      <img
        class="ts-blog-abertura__capa"
        :src="artigo.imagem.src"
        :width="artigo.imagem.largura"
        :height="artigo.imagem.altura"
        :alt="artigo.imagem.alt"
        fetchpriority="high"
      />
      <div class="ts-blog-abertura__painel">
        <NuxtLink class="ts-blog-selo" :to="rotas.blogCategoria(artigo.categoria.slug)">{{
          artigo.categoria.nome
        }}</NuxtLink>
        <h1 class="ts-blog-abertura__titulo">{{ artigo.titulo }}</h1>
        <p class="ts-blog-abertura__resumo">{{ artigo.linhaDeApoio ?? artigo.resumo }}</p>
        <p class="ts-blog-abertura__meta">
          <span>
            Por
            <NuxtLink :to="rotas.blogAutor(artigo.autor.slug)">{{ artigo.autor.nome }}</NuxtLink>
          </span>
          <span>
            Publicado em
            <time :datetime="artigo.publicadoEm">{{
              formatarData(artigo.publicadoEm, { ano: true })
            }}</time>
          </span>
          <span v-if="artigo.atualizadoEm !== artigo.publicadoEm">
            Atualizado em
            <time :datetime="artigo.atualizadoEm">{{
              formatarData(artigo.atualizadoEm, { ano: true })
            }}</time>
          </span>
          <span>{{ minutosDeLeitura(artigo.corpo) }} min de leitura</span>
          <a v-if="media?.media" href="#avaliacoes">
            Nota {{ media.media.toLocaleString('pt-BR') }} de 5 ({{ media.total }})
          </a>
        </p>
      </div>
    </div>
  </header>
</template>
