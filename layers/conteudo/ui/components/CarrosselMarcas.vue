<script setup lang="ts">
import { classificarHref } from '#layers/shared'
import type { Marca } from '../../domain/navegacao'

// T-0910 · REQ-09-09: os logos das marcas em carrossel **manual** (`Carrossel` de shared/ui, sem
// rotação nem botão de pausa — o protótipo tinha `data-autoplay`; seguimos o docs/testing.md,
// "nenhum carrossel anda sozinho", ver Pendências). As setas ficam no cabeçalho da seção, como no
// protótipo. O número do título é a contagem recebida. Marca com página é link; sem, só a imagem.
defineProps<{ marcas: readonly Marca[] }>()
</script>

<template>
  <section
    v-if="marcas.length"
    id="marcas"
    class="ts-secao ts-secao--cinza"
    aria-labelledby="t-marcas"
  >
    <div class="ts-container">
      <Carrossel
        :slides="marcas"
        aria-label="Marcas"
        classe-trilho="ts-carrossel__trilho ts-marcas"
        controles-antes
      >
        <template #controles="{ anterior, proximo, podeVoltar, podeAvancar }">
          <div class="ts-secao__cabeca">
            <h2 id="t-marcas" class="ts-secao__titulo">
              As {{ marcas.length }} marcas que vendemos
            </h2>
            <div class="ts-carrossel__controles">
              <button
                class="ts-carrossel__seta"
                type="button"
                aria-label="Marcas anteriores"
                :disabled="!podeVoltar"
                @click="anterior"
              >
                <svg aria-hidden="true"><use href="#i-chevron-left" /></svg>
              </button>
              <button
                class="ts-carrossel__seta"
                type="button"
                aria-label="Próximas marcas"
                :disabled="!podeAvancar"
                @click="proximo"
              >
                <svg aria-hidden="true"><use href="#i-chevron-right" /></svg>
              </button>
            </div>
          </div>
        </template>
        <template #slide="{ slide }">
          <NuxtLink
            v-if="classificarHref(slide.href) === 'interno'"
            class="ts-marca"
            :to="slide.href!"
          >
            <img
              :src="slide.logo.src"
              :width="slide.logo.largura"
              :height="slide.logo.altura"
              loading="lazy"
              :alt="slide.nome"
            />
          </NuxtLink>
          <component
            :is="slide.href ? 'a' : 'span'"
            v-else
            class="ts-marca"
            :href="slide.href ?? undefined"
            :target="slide.href ? '_blank' : undefined"
            :rel="slide.href ? 'noopener noreferrer' : undefined"
          >
            <img
              :src="slide.logo.src"
              :width="slide.logo.largura"
              :height="slide.logo.altura"
              loading="lazy"
              :alt="slide.nome"
            />
          </component>
        </template>
      </Carrossel>
    </div>
  </section>
</template>
