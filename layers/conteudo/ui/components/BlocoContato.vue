<script setup lang="ts">
import { useId } from 'vue'
import { formatarNumeroDeWhatsapp, linkDoWhatsapp, type HtmlSeguro } from '#layers/shared'
import type { Contato } from '../../domain/navegacao'

// T-1011 · REQ-10-08: o "Precisa falar com a gente?" do fim das páginas de ajuda
// (`contato-ajuda.html.j2`): o texto (o da política ou o padrão — a regra é `textoDeContato`,
// T-1001) e os canais como botões. Sem os dados da navegação, fica só o texto. O WhatsApp usa a
// variante `whatsapp`, nunca o verde de ação (ADR 0006).
// T-2108: o título muda na landing page (o padrão é o das páginas de ajuda).
withDefaults(
  defineProps<{
    texto: HtmlSeguro
    contato: Contato | null
    titulo?: string
  }>(),
  { titulo: 'Precisa falar com a gente?' },
)

const id = useId()
</script>

<template>
  <section class="ts-contato" :aria-labelledby="`${id}-titulo`">
    <div>
      <h2 :id="`${id}-titulo`">{{ titulo }}</h2>
      <p v-html="texto.html" />
    </div>
    <div v-if="contato" class="ts-contato__acoes">
      <a class="ts-btn ts-btn--whatsapp" :href="linkDoWhatsapp(contato.whatsapp)"
        ><Icone nome="whatsapp" />WhatsApp {{ formatarNumeroDeWhatsapp(contato.whatsapp) }}</a
      >
      <a class="ts-btn ts-btn--outline" :href="`mailto:${contato.email}`"
        ><Icone nome="mail" />{{ contato.email }}</a
      >
    </div>
  </section>
</template>
