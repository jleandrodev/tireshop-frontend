<script setup lang="ts">
// T-2008, T-2010 · REQ-20-05, REQ-20-07: a cabeça das listagens do blog (categoria, autor,
// autores): selo, H1, linha de apoio e "N artigos publicados". `faixa` é a versão clara de fundo
// inteiro (autor e autores); o avatar entra pelo slot.
withDefaults(
  defineProps<{
    selo: string
    titulo: string
    apoio?: string | null
    total?: number | null
    faixa?: boolean
  }>(),
  { apoio: null, total: null, faixa: false },
)

const contagem = (total: number) =>
  total === 1 ? '1 artigo publicado' : `${total} artigos publicados`
</script>

<template>
  <header class="ts-blog-cabeca-lista" :class="{ 'ts-blog-cabeca-lista--faixa': faixa }">
    <div class="ts-blog-cabeca-lista__miolo">
      <slot name="avatar" />
      <div class="ts-blog-cabeca-lista__texto">
        <p class="ts-blog-selo ts-blog-selo--claro">{{ selo }}</p>
        <h1>{{ titulo }}</h1>
        <p v-if="apoio" class="ts-blog-cabeca-lista__apoio">{{ apoio }}</p>
      </div>
      <p v-if="total !== null" class="ts-blog-cabeca-lista__total">{{ contagem(total) }}</p>
    </div>
  </header>
</template>
