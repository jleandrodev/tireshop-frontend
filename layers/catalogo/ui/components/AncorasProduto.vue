<script setup lang="ts">
import { computed } from 'vue'
import type { Produto } from '../../domain/produto'

// T-0426 · REQ-04-11: a barra de âncoras, fixa ao rolar (`position: sticky` do `.ts-ancoras`).
// Toda âncora tem destino: Avaliações só com avaliação (REQ-04-22) e Perguntas só com pergunta.
const props = defineProps<{ produto: Produto }>()

const ancoras = computed(() => [
  { id: 'descricao', rotulo: 'Descrição' },
  { id: 'ficha', rotulo: 'Ficha técnica' },
  { id: 'inmetro', rotulo: 'INMETRO' },
  { id: 'veiculos', rotulo: 'Veículos compatíveis' },
  ...(props.produto.temAvaliacao() ? [{ id: 'avaliacoes-produto', rotulo: 'Avaliações' }] : []),
  ...(props.produto.perguntas.length > 0 ? [{ id: 'faq', rotulo: 'Perguntas' }] : []),
])
</script>

<template>
  <nav class="ts-ancoras" aria-label="Seções desta página">
    <ul>
      <li v-for="ancora in ancoras" :key="ancora.id">
        <a :href="`#${ancora.id}`">{{ ancora.rotulo }}</a>
      </li>
    </ul>
  </nav>
</template>
