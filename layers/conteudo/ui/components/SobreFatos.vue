<script setup lang="ts">
import type { Fato } from '../../domain/institucional'

// T-1108 · REQ-11-02: os fatos "em poucas palavras", em cartões (4 colunas no computador, 2 no
// celular, pelo `institucional.css`). Vêm da API (Pendências do módulo 11). Sem fatos, some.
defineProps<{ fatos: readonly Fato[] }>()
</script>

<template>
  <section
    v-if="fatos.length"
    class="ts-secao ts-secao--info"
    aria-label="A TireShop em poucas palavras"
  >
    <div class="ts-container">
      <ul class="ts-sobre-fatos">
        <li v-for="fato in fatos" :key="fato.titulo">
          <strong>{{ fato.titulo }}</strong><span>{{ fato.texto }}</span>
        </li>
      </ul>
    </div>
  </section>
</template>
