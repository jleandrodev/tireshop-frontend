<script setup lang="ts">
import type { Produto } from '../../domain/produto'

// T-0428 · REQ-04-18 (N6): no celular, a barra fixa no pé com o preço e o Comprar (o CSS a mostra
// só abaixo de 900 px). Emite `comprar`: quem sabe a quantidade escolhida no cartão é a página.
// Só existe com preço (produto em estoque).
defineProps<{ produto: Produto }>()

const emit = defineEmits<{ comprar: [] }>()
</script>

<template>
  <div
    v-if="produto.mostraPreco() && produto.preco"
    class="ts-barra-compra"
    role="region"
    aria-label="Comprar"
  >
    <div class="ts-barra-compra__preco">
      <strong class="ts-num">{{ produto.preco.parcelado.total.formatar() }}</strong>
      <span
        >{{ produto.preco.parcelado.parcelas }}x de
        {{ produto.preco.parcelado.valorParcela.formatar() }} ·
        {{ produto.preco.aVista.valor.formatar() }} à vista</span
      >
    </div>
    <button class="ts-btn ts-btn--acao" type="button" @click="emit('comprar')">Comprar</button>
  </div>
</template>
