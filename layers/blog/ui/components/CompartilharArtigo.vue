<script setup lang="ts">
import { computed, ref, useId } from 'vue'

// T-2009 · REQ-20-06: "Compartilhar" da referência. Links simples (nada de terceiro carrega antes
// do clique, A15) para WhatsApp e Facebook, e o botão que copia o endereço do artigo.
const props = defineProps<{ titulo: string; url: string }>()

const whatsapp = computed(
  () => `https://wa.me/?text=${encodeURIComponent(`${props.titulo} ${props.url}`)}`,
)
const facebook = computed(
  () => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(props.url)}`,
)
const copiado = ref(false)
const idTitulo = useId()

async function copiar(): Promise<void> {
  try {
    await navigator.clipboard.writeText(props.url)
    copiado.value = true
  } catch {
    copiado.value = false
  }
}
</script>

<template>
  <section class="ts-blog-compartilhar" :aria-labelledby="idTitulo">
    <h2 :id="idTitulo" class="ts-blog-compartilhar__titulo">Compartilhe</h2>
    <ul>
      <li>
        <a class="ts-blog-compartilhar__botao" :href="whatsapp" target="_blank" rel="noopener">
          <Icone nome="whatsapp" /><span class="ts-sr-only">Compartilhar no WhatsApp</span>
        </a>
      </li>
      <li>
        <a class="ts-blog-compartilhar__botao" :href="facebook" target="_blank" rel="noopener">
          <Icone nome="facebook" /><span class="ts-sr-only">Compartilhar no Facebook</span>
        </a>
      </li>
      <li>
        <button class="ts-blog-compartilhar__botao" type="button" @click="copiar">
          <Icone nome="link" /><span class="ts-sr-only">Copiar o link do artigo</span>
        </button>
      </li>
    </ul>
    <p class="ts-blog-compartilhar__aviso" role="status">{{ copiado ? 'Link copiado.' : '' }}</p>
  </section>
</template>
