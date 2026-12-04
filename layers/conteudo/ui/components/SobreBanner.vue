<script setup lang="ts">
// T-1435 · REQ-14-05: o banner que abre o Sobre nós, com a arte do cliente (original em
// docs/design/artes/). O celular usa um recorte do lado do texto. Primeira dobra: sem `lazy`.
const BASE = '/img/institucional/banner-sobre-nos'
</script>

<template>
  <div class="ts-container ts-sobre-banner">
    <picture>
      <source
        media="(max-width: 899px)"
        :srcset="`${BASE}-m@1x.webp 480w, ${BASE}-m@2x.webp 960w`"
        sizes="100vw"
        width="960"
        height="717"
      />
      <img
        :src="`${BASE}-l@1x.webp`"
        :srcset="`${BASE}-l@1x.webp 1200w, ${BASE}-l@2x.webp 2400w`"
        sizes="(max-width: 1240px) 100vw, 1200px"
        width="2400"
        height="1018"
        alt="TireShop, sobre nós: desde 2001 entregando qualidade e segurança"
        fetchpriority="high"
      />
    </picture>
  </div>
</template>
