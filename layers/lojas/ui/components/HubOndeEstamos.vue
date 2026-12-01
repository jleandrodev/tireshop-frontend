<script setup lang="ts">
import type { LojaResumo } from '../../domain/loja-resumo'

// T-1214 · REQ-12-04 (RNF-03, ADR 0012): "Onde estamos" no hub — os endereços das lojas, cada um
// com "Abrir no Google Maps", e o mapa como capa (`CapaDeMapa` do kernel): nenhum `iframe` antes do
// toque. `HubDeLojas` não tem campo de mapa: a busca "TireShop Autocenter" no Google Maps fica fixa
// aqui, como no protótipo (Pendências, "Mapa do hub").
const MAPA_DO_HUB = 'https://www.google.com/maps?q=TireShop+Autocenter&output=embed'
const BUSCA_NO_GOOGLE_MAPS = 'https://www.google.com/maps/search/TireShop+Autocenter'

defineProps<{ lojas: readonly LojaResumo[] }>()
</script>

<template>
  <section class="ts-secao" aria-labelledby="t-mapa-hub">
    <div class="ts-container ts-hub__mapa">
      <div>
        <h2 id="t-mapa-hub" class="ts-secao__titulo">Onde estamos</h2>
        <ul class="ts-hub__enderecos">
          <li v-for="loja in lojas" :key="loja.slug">
            <strong>{{ loja.cidade }}/{{ loja.uf }}</strong>
            <span>{{ loja.endereco.logradouro }}</span>
            <a class="ts-link" :href="loja.mapaUrl" rel="noopener">Abrir no Google Maps</a>
          </li>
        </ul>
      </div>
      <CapaDeMapa
        :url-de-incorporacao="MAPA_DO_HUB"
        :url-do-google-maps="BUSCA_NO_GOOGLE_MAPS"
        titulo="Mapa das lojas TireShop no Google Maps"
      />
    </div>
  </section>
</template>
