<script setup lang="ts">
import { useId } from 'vue'
import type { LinhaDaFicha } from '../../domain/produto'

// T-0426 · REQ-04-13: os pares rótulo e valor, na ordem que a API mandou (nada acrescentado).
defineProps<{ ficha: readonly LinhaDaFicha[] }>()

const id = useId()
</script>

<template>
  <section id="ficha" class="ts-produto__secao" :aria-labelledby="`${id}-titulo`">
    <h2 :id="`${id}-titulo`">Ficha técnica</h2>
    <table class="ts-ficha">
      <tbody>
        <tr v-for="(linha, indice) in ficha" :key="indice">
          <th scope="row">{{ linha.rotulo }}</th>
          <td>{{ linha.valor }}</td>
        </tr>
      </tbody>
    </table>
  </section>
</template>
