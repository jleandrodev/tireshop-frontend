<script setup lang="ts">
import { computed } from 'vue'
import { formatarData } from '#layers/shared'
import { etapaAtual, type EtapaDoPedido } from '../../domain/pedido'

// T-1441 · REQ-14-11 (P13): o caminho do pedido, etapa por etapa; a atual leva `aria-current`.
const props = defineProps<{ etapas: readonly EtapaDoPedido[] }>()
const atual = computed(() => etapaAtual(props.etapas))
</script>

<template>
  <ol class="ts-trilha">
    <li
      v-for="(etapa, indice) in etapas"
      :key="etapa.titulo"
      class="ts-trilha__etapa"
      :class="{ 'ts-trilha__etapa--feita': etapa.concluida }"
      :aria-current="indice === atual ? 'step' : undefined"
    >
      <span class="ts-trilha__marca" aria-hidden="true" />
      <p class="ts-trilha__titulo">
        {{ etapa.titulo }}
        <span class="ts-sr-only">{{ etapa.concluida ? '(concluída)' : '(a fazer)' }}</span>
      </p>
      <p class="ts-trilha__texto">{{ etapa.descricao }}</p>
      <p v-if="etapa.data" class="ts-trilha__data">{{ formatarData(etapa.data) }}</p>
    </li>
  </ol>
</template>
