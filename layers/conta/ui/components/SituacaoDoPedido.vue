<script setup lang="ts">
import { rotuloDaSituacao, type SituacaoDoPedido } from '../../domain/pedido'

// T-1440 · REQ-14-10: a situação do pedido em palavras; o desenho só reforça.
defineProps<{ situacao: SituacaoDoPedido }>()
</script>

<template>
  <span class="ts-situacao" :class="`ts-situacao--${situacao.replaceAll('_', '-')}`">
    {{ rotuloDaSituacao(situacao) }}
  </span>
</template>
