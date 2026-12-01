<script setup lang="ts">
import type { Loja } from '../../domain/loja'

// T-1219 · REQ-12-10 (pedido de 26/11): a abertura da página de loja escolhe entre os três
// componentes pela regra do domínio (`loja.abertura()`), nunca os dois juntos: com banners, o
// carrossel e, logo abaixo, a introdução clara; sem banners, o hero preto. O H1 vive no que
// aparecer, sempre um só.
defineProps<{ loja: Loja }>()
</script>

<template>
  <template v-if="loja.abertura() === 'banners_e_introducao'">
    <LojaBanners :loja="loja" />
    <LojaIntroducao :loja="loja" />
  </template>
  <LojaHero v-else :loja="loja" />
</template>
