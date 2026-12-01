<script setup lang="ts">
import { useId } from 'vue'
import type { Imagem } from '#layers/shared'

// T-0426 · REQ-04-14: a etiqueta do INMETRO como imagem (fora da primeira dobra: `lazy`), ao
// lado da explicação dos três itens. Sem etiqueta, só a explicação. Notas de A a G estruturadas
// são a dúvida D5 do PRD (fora do escopo).
defineProps<{ inmetro?: Imagem }>()

const id = useId()
</script>

<template>
  <section id="inmetro" class="ts-produto__secao" :aria-labelledby="`${id}-titulo`">
    <h2 :id="`${id}-titulo`">Classificação do INMETRO</h2>
    <div class="ts-inmetro">
      <img
        v-if="inmetro"
        :src="inmetro.src"
        :width="inmetro.largura"
        :height="inmetro.altura"
        :alt="inmetro.alt"
        loading="lazy"
      />
      <div class="ts-inmetro__texto">
        <p>A etiqueta do Programa Brasileiro de Etiquetagem classifica cada pneu em três itens:</p>
        <ul>
          <li>
            <strong>Eficiência energética</strong> (resistência ao rolamento): de A, que gasta menos
            combustível, a G.
          </li>
          <li>
            <strong>Aderência em piso molhado</strong>: de A, que freia em menos espaço na chuva, a
            G.
          </li>
          <li><strong>Ruído externo</strong>: em decibéis; quanto menor, mais silencioso.</li>
        </ul>
      </div>
    </div>
  </section>
</template>
