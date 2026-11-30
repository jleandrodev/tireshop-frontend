<script setup lang="ts">
import type { Ordenacao } from '../../domain/criterio-de-listagem'
import type { OpcaoDeOrdenacao } from '../../domain/portas'

// T-0316 · REQ-03-06, REQ-03-09: o seletor de ordem, com as opções que a própria API manda
// (`ListaDeProdutos.ordenacoes`) — nunca uma lista fixa aqui. Classe `ts-ordenacao` do protótipo.
defineProps<{
  ordenacoes: readonly OpcaoDeOrdenacao[]
  ordemAtual: Ordenacao
}>()

const emit = defineEmits<{ ordenar: [ordem: Ordenacao] }>()
</script>

<template>
  <div class="ts-ordenacao">
    <Campo rotulo="Ordenar por" class="ts-ordenacao__campo">
      <template #default="slotProps">
        <select
          v-bind="slotProps"
          :value="ordemAtual"
          @change="emit('ordenar', ($event.target as HTMLSelectElement).value as Ordenacao)"
        >
          <option v-for="opcao in ordenacoes" :key="opcao.valor" :value="opcao.valor">
            {{ opcao.rotulo }}
          </option>
        </select>
      </template>
    </Campo>
  </div>
</template>
