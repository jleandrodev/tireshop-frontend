<script setup lang="ts">
import type { Destaque } from '../../domain/pagina-inicial'
import { iconeDaHome } from '../icones-da-home'

// T-0909 · REQ-09-11: "Compre com segurança" — os 4 itens da API e o botão do WhatsApp (token de
// terceiros, `ts-btn--whatsapp`). O link do WhatsApp vem por prop: a página o monta com o contato
// da navegação (Conteúdo, `linkDoWhatsapp`).
defineProps<{ itens: readonly Destaque[]; hrefWhatsapp: string | null }>()
</script>

<template>
  <section v-if="itens.length" class="ts-secao ts-secao--cinza" aria-labelledby="t-seg">
    <div class="ts-container">
      <div class="ts-secao__cabeca">
        <h2 id="t-seg" class="ts-secao__titulo">Compre com segurança</h2>
      </div>
      <ul class="ts-seguranca">
        <li v-for="item in itens" :key="item.titulo" class="ts-seguranca__item">
          <svg aria-hidden="true"><use :href="`#i-${iconeDaHome(item.icone)}`" /></svg>
          <h3>{{ item.titulo }}</h3>
          <p>{{ item.texto }}</p>
        </li>
      </ul>
      <a v-if="hrefWhatsapp" class="ts-btn ts-btn--whatsapp ts-seguranca__cta" :href="hrefWhatsapp"
        ><Icone nome="whatsapp" />Falar no WhatsApp</a
      >
    </div>
  </section>
</template>
