<script setup lang="ts">
import { formatarNumeroDeWhatsapp } from '#layers/shared'
import type { Loja } from '../../domain/loja'

// T-1217 · REQ-12-20 (ADR 0009): o botão flutuante da página de loja abre o WhatsApp **da loja**
// (o principal), nunca o do e-commerce. Mesma classe `ts-fab` do botão do site; o nome acessível
// diz que é o da loja.
defineProps<{ loja: Loja }>()
</script>

<template>
  <a
    class="ts-fab"
    :href="loja.linkWhatsapp()"
    :aria-label="`Falar no WhatsApp da loja: ${formatarNumeroDeWhatsapp(loja.whatsappPrincipal())}`"
  >
    <Icone nome="whatsapp" />
  </a>
</template>
