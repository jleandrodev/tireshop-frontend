<script setup lang="ts">
import { rotas } from '#layers/shared'

// T-2005 · REQ-20-05, REQ-20-06: o banner da barra lateral (na referência, a chamada para a loja).
// Preto com o amarelo da marca; o texto é o do próprio blog atual ("12x sem juros", "frete grátis
// para Sul e Sudeste"), e o botão leva aos pneus para carros.
</script>

<template>
  <div class="ts-blog-chamada">
    <p class="ts-blog-chamada__selo">Loja TireShop</p>
    <p class="ts-blog-chamada__titulo">Encontre o pneu certo para o seu carro</p>
    <p class="ts-blog-chamada__texto">
      As melhores marcas em até 12x sem juros e frete grátis para Sul e Sudeste.
    </p>
    <NuxtLink class="ts-btn ts-btn--brand" :to="rotas.categoria('pneus-para-carros')">
      Ver pneus
    </NuxtLink>
  </div>
</template>
