<script setup lang="ts">
import { computed } from 'vue'
import type { Avaliacao } from '../../domain/avaliacao'
import type { ResumoAvaliacoes } from '../../domain/resumo-avaliacoes'

// T-0708 · REQ-07-02, REQ-07-03: o miolo comum às duas variantes da faixa — o bloco da nota
// (`ts-nota`) e o carrossel de depoimentos (`ts-depoimentos`). Cada depoimento é `figure`, com as
// estrelas da nota dele, o texto em `blockquote` (texto puro, nunca `v-html`) e a assinatura em
// `figcaption`.
const props = defineProps<{ resumo: ResumoAvaliacoes; legenda: string }>()

const destaques = computed<readonly Avaliacao[]>(() => props.resumo.destaques)
</script>

<template>
  <div class="ts-reputacao">
    <div class="ts-nota">
      <p>
        <span class="ts-nota__valor">{{ resumo.nota?.formatada }}</span>
        <span class="ts-nota__de"> de 5</span>
      </p>
      <EstrelasAvaliacao :cheias="resumo.nota?.estrelasCheias() ?? 0" />
      <p>{{ legenda }}</p>
    </div>
    <Carrossel
      v-if="destaques.length > 0"
      class="ts-depoimentos"
      :slides="destaques"
      ariaLabel="Depoimentos"
    >
      <template #slide="{ slide }">
        <figure class="ts-depoimento">
          <EstrelasAvaliacao
            :cheias="slide.nota.estrelasCheias()"
            :rotulo="`${slide.nota.valor} de 5 estrelas`"
          />
          <blockquote>{{ slide.texto }}</blockquote>
          <figcaption>{{ slide.assinatura() }}</figcaption>
        </figure>
      </template>
    </Carrossel>
  </div>
</template>
