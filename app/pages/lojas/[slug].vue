<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/institucional.css'
import { metadadosDaLoja, useLojaDaRota } from '~~/layers/lojas'

// T-1226 · REQ-12-08, REQ-12-10, REQ-12-12, REQ-12-13, REQ-12-14, REQ-12-22, REQ-12-23: a página
// de loja, no layout `loja` (ADR 0009). Os blocos, na ordem: abertura (banners + introdução, ou o
// hero), cards de contato, vitrine (com o `CardProduto` de variante `loja` do Catálogo, posto
// aqui), serviços, marcas, mapa, condições e o fechamento (texto da liveSEO ou FAQ). Cada bloco
// some sozinho quando não tem conteúdo. A loja vem de `GET /lojas/{slug}` no servidor, a mesma
// busca do layout. Slug que não existe responde 404 (`app/error.vue`); falha da API mostra o
// estado de erro com "Tentar de novo", e a página responde 200.
definePageMeta({ layout: 'loja' })

const { loja, naoEncontrada, erro, recarregar, pronto } = useLojaDaRota()
await pronto

if (naoEncontrada.value) {
  throw createError({ statusCode: 404, statusMessage: 'Loja não encontrada' })
}

const origem = useRequestURL().origin
const metadados = computed(() => (loja.value ? metadadosDaLoja(loja.value, origem) : null))

useSeoMeta({
  title: () => metadados.value?.titulo ?? 'Loja física | TireShop',
  description: () => metadados.value?.descricao,
  robots: () => metadados.value?.robots ?? 'noindex, follow',
})
useHead({
  link: () => (metadados.value ? [{ rel: 'canonical', href: metadados.value.canonica }] : []),
  script: () =>
    (metadados.value?.jsonLd ?? []).map((bloco) => ({
      type: 'application/ld+json',
      innerHTML: JSON.stringify(bloco),
    })),
})
</script>

<template>
  <div v-if="loja" class="ts-pagina--loja">
    <LojaAbertura :loja="loja" />
    <LojaCardsDeContato :loja="loja" />
    <LojaVitrine :loja="loja" v-slot="{ produto, linkWhatsapp }">
      <CardProduto :produto="produto" variante="loja" :link-whatsapp="linkWhatsapp" />
    </LojaVitrine>
    <LojaServicos :loja="loja" />
    <LojaMarcas :loja="loja" />
    <LojaMapa :loja="loja" />
    <LojaCondicoes :loja="loja" />
    <LojaFechamento :loja="loja" />
  </div>
  <div v-else-if="erro" class="ts-container ts-pagina ts-loja-erro">
    <h1>Loja física TireShop</h1>
    <EstadoDeErro :erro="erro" @tentar="recarregar()" />
  </div>
</template>
