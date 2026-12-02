<script setup lang="ts">
import type { ErroDeCatalogo, ListaDeProdutos } from '../../domain/portas'
import type { EstadoDaListagem } from '../composables/use-listagem'

// T-0316 · REQ-03-07, REQ-03-10, REQ-03-13: a grade de cards (`ts-grade-produtos`), ou o estado
// vazio/erro no lugar dela — nunca os dois juntos. `EstadoVazio`/`EstadoDeErro` (shared/ui,
// T-0113) são quem decide o texto; esta tela só liga os eventos.
defineProps<{
  estado: EstadoDaListagem
  lista: ListaDeProdutos | null
  erro: ErroDeCatalogo | null
}>()

const emit = defineEmits<{ comprar: [id: string]; tentar: []; limpar: [] }>()
</script>

<template>
  <div>
    <EstadoDeErro v-if="estado === 'erro' && erro" :erro="erro" @tentar="emit('tentar')" />
    <EstadoVazio
      v-else-if="estado === 'vazio'"
      titulo="Nenhum pneu com esses filtros"
      texto="Tente remover algum filtro para ver mais opções."
    >
      <button type="button" class="ts-link" @click="emit('limpar')">Limpar os filtros</button>
    </EstadoVazio>
    <div v-else-if="lista" class="ts-grade-produtos">
      <CardProduto
        v-for="(produto, indice) in lista.itens"
        :key="produto.id"
        :produto="produto"
        :prioritario="indice < 3"
        @comprar="emit('comprar', $event)"
      />
    </div>
  </div>
</template>
