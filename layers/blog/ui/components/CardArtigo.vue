<script setup lang="ts">
import { formatarDataCurta, rotas } from '#layers/shared'
import type { ArtigoResumo } from '../../domain/artigo'

// T-1615 · REQ-16-01, REQ-16-02, REQ-16-04 (wireframe P27, C11): o card de um artigo. O link do
// título cobre o card; categoria e autor continuam clicáveis por cima. A capa é decorativa (o
// título está ao lado).
// T-2004 · REQ-20-04, REQ-20-05: o selo da categoria abre o texto e o rodapé leva autor e data,
// como nas referências. `sobreposta` põe o texto sobre a capa (destaque e mosaico); `compacta` é a
// miniatura ao lado do título (listas e barra lateral), sem resumo e sem o autor.
const props = withDefaults(
  defineProps<{
    artigo: ArtigoResumo
    nivelTitulo?: 'h2' | 'h3'
    variante?: 'padrao' | 'sobreposta' | 'compacta'
    /** A capa é a imagem principal da primeira dobra: sem `lazy`, com prioridade. */
    prioridade?: boolean
  }>(),
  { nivelTitulo: 'h3', variante: 'padrao', prioridade: false },
)
</script>

<template>
  <article class="ts-blog-card" :class="`ts-blog-card--${props.variante}`">
    <img
      class="ts-blog-card__capa"
      :src="artigo.imagem.src"
      :width="artigo.imagem.largura"
      :height="artigo.imagem.altura"
      alt=""
      :loading="prioridade ? undefined : 'lazy'"
      :fetchpriority="prioridade ? 'high' : undefined"
    />
    <div class="ts-blog-card__texto">
      <NuxtLink
        class="ts-blog-card__categoria ts-blog-selo"
        :to="rotas.blogCategoria(artigo.categoria.slug)"
      >
        {{ artigo.categoria.nome }}
      </NuxtLink>
      <component :is="nivelTitulo" class="ts-blog-card__titulo">
        <NuxtLink :to="rotas.blogArtigo(artigo.slug)">{{ artigo.titulo }}</NuxtLink>
      </component>
      <p v-if="variante === 'padrao'" class="ts-blog-card__resumo">{{ artigo.resumo }}</p>
      <p class="ts-blog-card__rodape">
        <template v-if="variante !== 'compacta'">
          <AvatarDoAutor :autor="artigo.autor" mini />
          <NuxtLink class="ts-blog-card__autor" :to="rotas.blogAutor(artigo.autor.slug)">{{
            artigo.autor.nome
          }}</NuxtLink>
          <span aria-hidden="true">·</span>
        </template>
        <time :datetime="artigo.publicadoEm">{{ formatarDataCurta(artigo.publicadoEm) }}</time>
      </p>
    </div>
  </article>
</template>
