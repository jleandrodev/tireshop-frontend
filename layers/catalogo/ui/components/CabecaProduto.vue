<script setup lang="ts">
import { computed } from 'vue'
import { rotas } from '#layers/shared'
import type { Produto } from '../../domain/produto'
import { textoDaAvaliacao } from '../../domain/produto-resumo'

// T-0419 · REQ-04-04, REQ-04-22 (04/11): marca, código, H1, estrelas, selo "Original do…" e a
// frase dos índices, dentro do cartão de compra (`ts-compra__cabeca`). As estrelas levam à
// seção `#avaliacoes-produto`; sem avaliação, não há estrelas nem link. A garantia não aparece
// aqui — só na faixa de confiança e na ficha (REQ-04-10).
const props = defineProps<{ produto: Produto }>()

const nota = computed(() =>
  props.produto.nota?.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }),
)
const estrelasCheias = computed(() => Math.round(props.produto.nota ?? 0))
</script>

<template>
  <header class="ts-compra__cabeca">
    <p class="ts-produto__marca">
      <a :href="rotas.categoria(produto.marca.slug)">{{ produto.marca.nome }}</a>
      <span aria-hidden="true"> · </span>
      <span class="ts-num">Cód. {{ produto.id }}</span>
    </p>
    <h1>{{ produto.nome }}</h1>
    <div class="ts-produto__meta">
      <a v-if="produto.temAvaliacao()" class="ts-produto__nota" href="#avaliacoes-produto">
        <span class="ts-estrelas" role="img" :aria-label="textoDaAvaliacao(produto.resumo())">
          <Icone
            v-for="estrela in 5"
            :key="estrela"
            nome="star-cheia"
            :class="{ 'ts-estrela--vazia': estrela > estrelasCheias }"
          />
        </span>
        <span class="ts-num" aria-hidden="true"
          >{{ nota }} ({{ produto.totalAvaliacoes ?? 0 }} avaliações)</span
        >
      </a>
      <span v-if="produto.temSeloOriginal()" class="ts-selo ts-selo--original"
        ><Icone nome="shield-check" />Original do {{ produto.originalDe }}</span
      >
      <span v-if="produto.fraseDosIndices()" class="ts-produto__indices">{{
        produto.fraseDosIndices()
      }}</span>
    </div>
  </header>
</template>
