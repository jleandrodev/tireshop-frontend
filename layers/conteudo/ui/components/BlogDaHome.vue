<script setup lang="ts">
import { formatarDataCurta } from '#layers/shared'
import type { ArtigoDoBlog } from '../../domain/pagina-inicial'

// T-0912 · REQ-09-12: "Guia do Pneu" — os 3 artigos mais recentes, com link para o blog atual
// (fora deste site). Grade de 3 no computador; no celular, o `home.css` torna a `ul.ts-blog` um
// carrossel manual, com as setas "Artigo anterior" e "Próximo artigo" (sobre o `Carrossel` de
// shared/ui). A arte já traz o título escrito: `alt` vazio, para não ler duas vezes. O destino de
// "Ver todos os artigos" vem por prop (não está no contrato; ver Pendências).
defineProps<{ artigos: readonly ArtigoDoBlog[]; hrefTodos: string | null }>()
</script>

<template>
  <section v-if="artigos.length" class="ts-secao" aria-labelledby="t-blog">
    <div class="ts-container">
      <div class="ts-secao__cabeca">
        <h2 id="t-blog" class="ts-secao__titulo">Guia do Pneu</h2>
        <a v-if="hrefTodos" class="ts-link" :href="hrefTodos">Ver todos os artigos</a>
      </div>
      <Carrossel
        :slides="artigos"
        aria-label="Artigos do blog"
        classe-raiz="ts-carrossel ts-blog-carrossel"
        classe-trilho="ts-blog"
        classe-controles="ts-carrossel__controles ts-blog__controles"
        rotulo-anterior="Artigo anterior"
        rotulo-proximo="Próximo artigo"
      >
        <template #slide="{ slide }">
          <article class="ts-artigo">
            <img
              class="ts-artigo__img"
              :src="slide.imagem.src"
              :width="slide.imagem.largura"
              :height="slide.imagem.altura"
              loading="lazy"
              alt=""
            />
            <p class="ts-artigo__cat">
              {{ slide.categoria }} <span aria-hidden="true">·</span>
              {{ formatarDataCurta(slide.data) }}
            </p>
            <h3>
              <a :href="slide.href">{{ slide.titulo }}</a>
            </h3>
            <p>{{ slide.resumo }}</p>
          </article>
        </template>
      </Carrossel>
    </div>
  </section>
</template>
