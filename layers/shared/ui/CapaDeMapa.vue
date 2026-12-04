<script setup lang="ts">
// T-1431 · REQ-14-01 (ADR 0012, revisão de 02/12/2026): o mapa aparece direto, como no protótipo —
// um `iframe` com `loading="lazy"`, que o navegador só pede quando a seção se aproxima da tela.
// Vale só para mapa: vídeo continua com capa clicável (`CapaDeVideo`). "Abrir no Google Maps" é um
// link da própria seção (`LojaMapa`, `HubOndeEstamos`).
defineProps<{
  urlDeIncorporacao: string
  titulo: string
}>()
</script>

<template>
  <div class="ts-mapa">
    <iframe
      :src="urlDeIncorporacao"
      :title="titulo"
      loading="lazy"
      referrerpolicy="no-referrer-when-downgrade"
      allowfullscreen
    />
  </div>
</template>
