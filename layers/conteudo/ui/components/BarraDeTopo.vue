<script setup lang="ts">
import { linkDoWhatsapp, rotas } from '#layers/shared'

// T-0206 · REQ-02-03 (RF-01): um link só para o WhatsApp (não para o discador — o protótipo trata
// os dois ícones como um atalho só). O nome do link é o próprio texto: número e rótulo (T-1434).
// T-1439 · REQ-14-09: "Meus Pedidos" leva à conta (quem não entrou passa antes pelo login).
defineProps<{ telefone: string; whatsapp: string }>()
</script>

<template>
  <div class="ts-topbar ts-on-ink">
    <div class="ts-container ts-topbar__row">
      <a :href="linkDoWhatsapp(whatsapp)" class="ts-topbar__contato">
        <span class="ts-topbar__icones" aria-hidden="true">
          <Icone nome="phone" />
          <Icone nome="whatsapp" />
        </span>
        <span class="ts-topbar__numero">{{ telefone }}</span>
        {{ ' ' }}
        <span class="ts-topbar__rotulo">Telefone e WhatsApp</span>
      </a>
      <nav aria-label="Atalhos" class="ts-topbar__links">
        <NuxtLink :to="rotas.meusPedidos()">Meus Pedidos</NuxtLink>
        <a :href="rotas.politica('perguntas-frequentes')">Ajuda</a>
      </nav>
    </div>
  </div>
</template>
