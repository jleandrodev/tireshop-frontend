<script setup lang="ts">
import { formatarNumeroDeWhatsapp, linkDoWhatsapp, rotas } from '#layers/shared'
import type { LojaResumo } from '../../domain/loja-resumo'

// T-1213 · REQ-12-02 (spec 12, seção 6): o cartão de uma loja no hub `/lojas`, com os três
// caminhos — WhatsApp da loja, "Ver a loja" e "Como chegar". Classes `ts-loja-hub*` do protótipo
// (partials de `lojas.html.j2`), sem CSS novo. O link da fachada é decorativo (fora da ordem de
// tabulação e escondido do leitor de tela); o link de verdade é o do título. Recebe o resumo
// pronto: não busca nada.
defineProps<{ loja: LojaResumo }>()
</script>

<template>
  <article :id="`loja-${loja.slug}`" class="ts-loja-hub">
    <a class="ts-loja-hub__foto" :href="rotas.loja(loja.slug)" tabindex="-1" aria-hidden="true">
      <img
        :src="loja.foto.src"
        :width="loja.foto.largura"
        :height="loja.foto.altura"
        loading="lazy"
        alt=""
      />
    </a>
    <div class="ts-loja-hub__corpo">
      <h2>
        <a :href="rotas.loja(loja.slug)"
          >{{ loja.cidade }} <span class="ts-loja__uf">{{ loja.uf }}</span></a
        >
      </h2>
      <address>{{ loja.endereco.linhas()[0] }}<br />{{ loja.endereco.linhas()[1] }}</address>
      <p class="ts-loja-hub__horario">{{ loja.horario.emUmaLinha() }}</p>
      <ul class="ts-loja-hub__servicos" aria-label="Serviços">
        <li v-for="servico in loja.servicosEmDestaque()" :key="servico">{{ servico }}</li>
      </ul>
      <div class="ts-loja-hub__acoes">
        <a class="ts-btn ts-btn--whatsapp" :href="linkDoWhatsapp(loja.whatsappPrincipal())"
          ><Icone nome="whatsapp" />{{ formatarNumeroDeWhatsapp(loja.whatsappPrincipal()) }}</a
        >
        <a class="ts-btn ts-btn--outline" :href="rotas.loja(loja.slug)"
          ><Icone nome="store" />Ver a loja</a
        >
        <a class="ts-link" :href="loja.mapaUrl" rel="noopener"
          ><Icone nome="map-pin" />Como chegar</a
        >
      </div>
    </div>
  </article>
</template>
