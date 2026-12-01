<script setup lang="ts">
import { formatarNumeroDeWhatsapp } from '#layers/shared'
import type { Loja } from '../../domain/loja'

// T-1219 · REQ-12-10, REQ-12-12: Hero preto da loja (`loja-hero.html.j2`, componente 1 de 3): abre
// a página quando a loja não tem banners; a cidade em amarelo sobre o preto (`ts-loja-
// hero__cidade`).
// O H1 único da página ("TireShop Autocenter" como prefixo menor, "Loja de pneus em <cidade>"), a
// frase de apresentação como veio, o WhatsApp da loja, "Agendar serviços" (só com URL) e a
// fachada. Nada de endereço em lista, orçamento ou mapa (ficam nos cards logo abaixo).
defineProps<{ loja: Loja }>()
</script>

<template>
  <header class="ts-loja-hero">
    <div class="ts-container ts-loja-hero__grade">
      <div class="ts-loja-hero__texto">
        <h1 class="ts-loja-hero__titulo">
          <span class="ts-loja-hero__prefixo">TireShop Autocenter</span> Loja de pneus em
          <span class="ts-loja-hero__cidade">{{ loja.cidade }}</span>
        </h1>
        <p class="ts-loja-hero__frase">{{ loja.apresentacao }}</p>
        <div class="ts-loja-hero__acoes">
          <a class="ts-btn ts-btn--whatsapp" :href="loja.linkWhatsapp()"
            ><Icone nome="whatsapp" />WhatsApp
            {{ formatarNumeroDeWhatsapp(loja.whatsappPrincipal()) }}</a
          >
          <a v-if="loja.temAgendamento()" class="ts-btn ts-btn--brand" :href="loja.agendamentoUrl"
            ><Icone nome="wrench" />Agendar serviços</a
          >
        </div>
      </div>
      <figure class="ts-loja-hero__foto">
        <img
          :src="loja.foto.src"
          :width="loja.foto.largura"
          :height="loja.foto.altura"
          :alt="loja.foto.alt"
        />
        <figcaption>{{ loja.endereco.logradouro }}</figcaption>
      </figure>
    </div>
  </header>
</template>
