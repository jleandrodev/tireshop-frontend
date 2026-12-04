<script setup lang="ts">
// T-0317 · REQ-03-11: a barra fixa do celular (`.ts-filtros-barra`, só visível <= 899px, CSS de
// T-0005). Só a própria presença no DOM já reposiciona o FAB do WhatsApp por cima dela
// (`body:has(.ts-filtros-barra) .ts-fab`, CSS já existente) — nada a fazer aqui por isso.
defineProps<{
  numeroDeFiltros: number
}>()

const emit = defineEmits<{ abrirFiltros: []; abrirOrdenacao: [] }>()
</script>

<template>
  <div class="ts-filtros-barra" aria-label="Filtrar e ordenar">
    <button type="button" class="ts-btn ts-btn--ink" @click="emit('abrirFiltros')">
      Filtrar<span v-if="numeroDeFiltros > 0" class="ts-filtros-barra__n">{{
        numeroDeFiltros
      }}</span>
    </button>
    <Botao type="button" variante="contorno" @click="emit('abrirOrdenacao')">Ordenar</Botao>
  </div>
</template>
