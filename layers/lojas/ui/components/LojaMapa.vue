<script setup lang="ts">
import type { Loja } from '../../domain/loja'

// T-1224 · REQ-12-17 (RNF-03, ADR 0012): "Como chegar" — endereço, CNPJ (quando há), "Abrir no
// Google Maps", o Instagram da loja (quando há) e o mapa como capa (`CapaDeMapa` do kernel): nenhum
// `iframe` antes do toque. Diferença de propósito para o protótipo, que tinha o `iframe` com
// `loading="lazy"` (antipadrão A15).
defineProps<{ loja: Loja }>()
</script>

<template>
  <section id="mapa" class="ts-secao ts-secao--cinza" aria-labelledby="t-mapa">
    <div class="ts-container ts-loja-mapa">
      <div class="ts-loja-mapa__dados">
        <h2 id="t-mapa" class="ts-secao__titulo">Como chegar</h2>
        <address>{{ loja.endereco.linhas()[0] }}<br />{{ loja.endereco.linhas()[1] }}</address>
        <p v-if="loja.cnpj" class="ts-loja-mapa__cnpj">CNPJ {{ loja.cnpj }}</p>
        <a class="ts-btn ts-btn--ink" :href="loja.mapa.link" rel="noopener"
          ><Icone nome="map-pin" />Abrir no Google Maps</a
        >
        <a
          v-if="loja.contato.instagram"
          class="ts-link ts-loja-mapa__insta"
          :href="loja.contato.instagram"
          rel="noopener"
          ><Icone nome="instagram" />Instagram da loja</a
        >
      </div>
      <CapaDeMapa
        :url-de-incorporacao="loja.mapa.embed"
        :url-do-google-maps="loja.mapa.link"
        :titulo="`Mapa da TireShop ${loja.cidade} no Google Maps`"
      />
    </div>
  </section>
</template>
