<script setup lang="ts">
import { formatarNumeroDeWhatsapp } from '#layers/shared'
import type { Loja } from '../../domain/loja'

// T-1219 · REQ-12-10, REQ-12-12: Introdução clara da loja (`loja-intro.html.j2`, componente 3 de
// 3): fundo branco, logo abaixo dos banners; a cidade leva um traço amarelo embaixo (`ts-loja-
// intro__cidade`) — amarelo como texto não tem contraste sobre branco.
// O H1 único da página ("TireShop Autocenter" como prefixo menor, "Loja de pneus em <cidade>"), a
// frase de apresentação como veio, o WhatsApp da loja, "Agendar serviços" (só com URL) e a
// fachada. Nada de endereço em lista, orçamento ou mapa (ficam nos cards logo abaixo).
defineProps<{ loja: Loja }>()
</script>

<template>
  <header class="ts-loja-intro">
    <div class="ts-container ts-loja-intro__grade">
      <div class="ts-loja-intro__texto">
        <h1 class="ts-loja-intro__titulo">
          <span class="ts-loja-intro__prefixo">TireShop Autocenter</span> Loja de pneus em
          <span class="ts-loja-intro__cidade">{{ loja.cidade }}</span>
        </h1>
        <p class="ts-loja-intro__frase">{{ loja.apresentacao }}</p>
        <div class="ts-loja-intro__acoes">
          <a class="ts-btn ts-btn--whatsapp" :href="loja.linkWhatsapp()"
            ><Icone nome="whatsapp" />WhatsApp
            {{ formatarNumeroDeWhatsapp(loja.whatsappPrincipal()) }}</a
          >
          <a v-if="loja.temAgendamento()" class="ts-btn ts-btn--brand" :href="loja.agendamentoUrl"
            ><Icone nome="wrench" />Agendar serviços</a
          >
        </div>
      </div>
      <figure class="ts-loja-intro__foto">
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
