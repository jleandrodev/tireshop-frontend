<script setup lang="ts">
import { classificarHref } from '#layers/shared'
import type { ArteDaCategoria } from '../../domain/categoria'

// T-1432 · REQ-14-02 (REQ-03-01): a arte da primeira dobra, à esquerda do cartão do filtro, como
// no protótipo (`categoria.html.j2`): uma imagem por tamanho e o link, quando a API manda um. É a
// maior imagem da dobra: sem `lazy` e com prioridade.
defineProps<{ arte: ArteDaCategoria }>()
</script>

<template>
  <component
    :is="arte.href ? 'a' : 'div'"
    class="ts-categoria__arte"
    :href="arte.href ?? undefined"
    :target="arte.href && classificarHref(arte.href) !== 'interno' ? '_blank' : undefined"
    :rel="arte.href && classificarHref(arte.href) !== 'interno' ? 'noopener' : undefined"
  >
    <picture>
      <source media="(max-width: 899px)" :srcset="arte.celular.src" />
      <img
        :src="arte.computador.src"
        :width="arte.computador.largura"
        :height="arte.computador.altura"
        :alt="arte.computador.alt"
        fetchpriority="high"
      />
    </picture>
  </component>
</template>
