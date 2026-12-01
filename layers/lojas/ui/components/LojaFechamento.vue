<script setup lang="ts">
import { computed } from 'vue'
import { formatarNumeroDeWhatsapp } from '#layers/shared'
import type { Loja } from '../../domain/loja'

// T-1225 · REQ-12-19: o fim da página de loja, pela regra do domínio (`loja.fechamento()`): o texto
// de apoio da liveSEO quando existe (com "Ler mais", `TextoDeApoio` do kernel); senão, o FAQ da
// loja em acordeão (`Acordeao`) com o botão do WhatsApp da loja; sem os dois, nada. Nunca os dois.
// O `FAQPage` sai dos metadados (T-1206), aplicados pela página.
const props = defineProps<{ loja: Loja }>()

const fechamento = computed(() => props.loja.fechamento())
const perguntas = computed(() =>
  props.loja.faq.map((item, indice) => ({
    id: `p${indice + 1}`,
    pergunta: item.pergunta,
    resposta: item.resposta,
  })),
)
</script>

<template>
  <section
    v-if="fechamento === 'texto' && loja.textoApoio"
    id="sobre-a-loja"
    class="ts-secao ts-secao--cinza"
    :aria-label="`Sobre a loja de ${loja.cidade}`"
  >
    <div class="ts-container">
      <TextoDeApoio
        :titulo="loja.textoApoio.titulo"
        nivel-titulo="h2"
        :corpo="loja.textoApoio.html"
      />
    </div>
  </section>
  <section v-else-if="fechamento === 'faq'" id="faq" class="ts-secao" aria-labelledby="t-faq">
    <div class="ts-container ts-faq-grade">
      <div class="ts-faq-grade__lado">
        <h2 id="t-faq" class="ts-secao__titulo">Perguntas sobre a loja</h2>
        <p>Não achou a resposta? Fale com a equipe de {{ loja.cidade }} pelo WhatsApp.</p>
        <a class="ts-btn ts-btn--whatsapp" :href="loja.linkWhatsapp()"
          ><Icone nome="whatsapp" />{{ formatarNumeroDeWhatsapp(loja.whatsappPrincipal()) }}</a
        >
      </div>
      <Acordeao :itens="perguntas" prefixo-id="faq" />
    </div>
  </section>
</template>
