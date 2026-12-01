<script setup lang="ts">
// T-0426 · REQ-04-10: as quatro garantias da compra. A garantia do fabricante aparece aqui (e na
// ficha), nunca no cartão de compra. Sem garantia na API, o item fala da garantia de fábrica sem
// prazo — a faixa continua com quatro itens.
defineProps<{ garantia?: string }>()
</script>

<template>
  <ul class="ts-confianca" aria-label="Garantias da compra">
    <li><Icone nome="file-text" />Nota fiscal em todo pedido</li>
    <li><Icone nome="shield-check" />{{ garantia ?? 'Garantia de fábrica contra defeitos' }}</li>
    <li><Icone nome="package" />Troca ou devolução em até 7 dias</li>
    <li><Icone nome="lock" />Site seguro, dados não compartilhados</li>
  </ul>
</template>
