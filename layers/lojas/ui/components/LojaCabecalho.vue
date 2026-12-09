<script setup lang="ts">
import { computed } from 'vue'
import { formatarNumeroDeWhatsapp, linkDeTelefone, rotas } from '#layers/shared'
import type { Loja } from '../../domain/loja'

// T-1216 · REQ-12-09 (ADR 0009): o cabeçalho da página de loja (`cabecalho-loja.html.j2`). Só a
// marca, os contatos e as ações **da loja**: sem barra de topo, busca, menu, carrinho e Entrar. O
// logo é o único link para o e-commerce (a Home; 26/11: sem o botão "Loja online"). "Agendar
// serviço" só quando a loja tem URL de agendamento. No celular só "Solicite orçamento" fica no
// topo (cliente, 01/12/2026); agendamento e redes saem. Nenhum botão usa o verde de ação.
const props = defineProps<{ loja: Loja }>()

// O protótipo mostra só o primeiro telefone quando a API manda dois ("A / B").
const telefone = computed(() => props.loja.contato.telefone.split('/')[0]!.trim())
const whatsapp = computed(() => props.loja.whatsappPrincipal())
</script>

<template>
  <header class="ts-lojahead">
    <div class="ts-container ts-lojahead__row">
      <div class="ts-lojahead__marca">
        <a
          class="ts-lojahead__logo"
          :href="rotas.home()"
          aria-label="TireShop, ir para a loja online"
          ><img
            src="/img/logo-tireshop-sobre-cor.svg"
            width="147"
            height="40"
            alt="TireShop Autocenter"
        /></a>
        <p class="ts-lojahead__cidade"><span>Autocenter</span> {{ loja.cidade }}</p>
      </div>
      <ul class="ts-lojahead__contato" :aria-label="`Contatos da loja de ${loja.cidade}`">
        <li>
          <a :href="linkDeTelefone(telefone)"
            ><Icone nome="phone" /><span class="ts-num">{{ telefone }}</span></a
          >
        </li>
        <li>
          <a :href="loja.linkWhatsapp()"
            ><Icone nome="whatsapp" /><span class="ts-num"
              >WhatsApp {{ formatarNumeroDeWhatsapp(whatsapp) }}</span
            ></a
          >
        </li>
      </ul>
      <nav class="ts-lojahead__acoes" aria-label="Ações da loja">
        <a
          v-if="loja.temAgendamento()"
          class="ts-btn ts-btn--ink ts-lojahead__extra"
          :href="loja.agendamentoUrl"
          >Agendar serviço</a
        >
        <a class="ts-btn ts-btn--ink ts-lojahead__orcamento" :href="loja.orcamentoUrl"
          >Solicite orçamento</a
        >
      </nav>
      <ul
        v-if="loja.contato.instagram || loja.contato.facebook"
        class="ts-lojahead__redes"
        aria-label="Redes sociais"
      >
        <li v-if="loja.contato.instagram">
          <a
            :href="loja.contato.instagram"
            rel="noopener"
            :aria-label="`Instagram da TireShop ${loja.cidade}`"
            ><Icone nome="instagram"
          /></a>
        </li>
        <li v-if="loja.contato.facebook">
          <a :href="loja.contato.facebook" rel="noopener" aria-label="TireShop no Facebook"
            ><Icone nome="facebook"
          /></a>
        </li>
      </ul>
    </div>
  </header>
</template>
