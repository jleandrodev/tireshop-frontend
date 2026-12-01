<script setup lang="ts">
import type { OpcaoDeEntrega } from '../../domain/pagina-inicial'
import { iconeDaEntrega } from '../icones-da-home'

// T-0909 · REQ-09-08: "Entrega em todo o Brasil", os dois cartões (classes `ts-entrega*`). O link
// "Ver oficinas conveniadas" do protótipo não entra: não tem destino no contrato (Pendências).
defineProps<{ opcoes: readonly OpcaoDeEntrega[] }>()
</script>

<template>
  <section v-if="opcoes.length" id="entrega" class="ts-secao" aria-labelledby="t-entrega">
    <div class="ts-container">
      <div class="ts-secao__cabeca">
        <div>
          <h2 id="t-entrega" class="ts-secao__titulo">Entrega em todo o Brasil</h2>
          <p class="ts-secao__intro">Você escolhe onde receber na hora de fechar o pedido.</p>
        </div>
      </div>
      <div class="ts-entrega">
        <div v-for="(opcao, indice) in opcoes" :key="opcao.titulo" class="ts-entrega__opcao">
          <svg aria-hidden="true"><use :href="`#i-${iconeDaEntrega(indice)}`" /></svg>
          <h3>{{ opcao.titulo }}</h3>
          <p>{{ opcao.texto }}</p>
        </div>
      </div>
    </div>
  </section>
</template>
