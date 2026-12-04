<script setup lang="ts">
import type { Totais } from '../../domain/carrinho'

// T-1445 · REQ-14-15 (P07, "Mobile"): o total e o "Finalizar compra" fixos no pé da tela (o CSS
// só mostra a barra abaixo de 900 px; mesma casca da barra de compra da página de produto).
defineProps<{ totais: Totais; urlDoCheckout: string }>()

const emit = defineEmits<{ finalizar: []; iniciar: [] }>()
</script>

<template>
  <div class="ts-barra-compra" role="region" aria-label="Finalizar compra">
    <div class="ts-barra-compra__preco">
      <strong class="ts-num">{{ totais.aVista.formatar() }}</strong>
      <span>à vista, no Pix ou boleto</span>
    </div>
    <a
      v-if="urlDoCheckout"
      class="ts-btn ts-btn--acao"
      :href="urlDoCheckout"
      @click="emit('iniciar')"
      >Finalizar compra</a
    >
    <button
      v-else
      type="button"
      class="ts-btn ts-btn--acao"
      @click="(emit('iniciar'), emit('finalizar'))"
    >
      Finalizar compra
    </button>
  </div>
</template>
