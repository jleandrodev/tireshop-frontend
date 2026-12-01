<script setup lang="ts">
import type { BannerLoja } from '../../domain/banner-loja'
import type { Loja } from '../../domain/loja'

// T-1218 · REQ-12-11 (spec 12, seção 6): as promoções da própria loja (`banner-loja.html.j2`),
// numa faixa de 1600×250 logo abaixo do cabeçalho, sobre o `Carrossel` do kernel. Só anda por ação
// do usuário (setas, pontos, arraste): nada de rotação automática. Cada banner leva ao destino dele,
// resolvido pela `Loja` (`destinoDoBanner`: mapa, WhatsApp da loja, orçamento ou URL). O texto do
// banner está no `alt`; o primeiro carrega com prioridade, os outros são preguiçosos. No celular,
// a arte própria (`imagemCelular`, 800×400) quando houver. Sem banners, nada.
const props = defineProps<{ loja: Loja }>()

function atributosDoSlide(total: number) {
  return (indice: number): Record<string, string> => ({
    role: 'group',
    'aria-roledescription': 'slide',
    'aria-label': `${indice + 1} de ${total}`,
  })
}

function destino(banner: BannerLoja): string {
  return props.loja.destinoDoBanner(banner)
}
</script>

<template>
  <section
    v-if="loja.banners.length"
    class="ts-banner ts-banner--faixa"
    aria-roledescription="carrossel"
    aria-label="Promoções da loja"
  >
    <Carrossel
      :slides="loja.banners"
      tag-trilho="div"
      classe-raiz="ts-banner__carrossel"
      classe-trilho="ts-banner__trilho"
      classe-item="ts-banner__slide"
      :atributos-do-item="atributosDoSlide(loja.banners.length)"
    >
      <template #slide="{ slide, indice }">
        <a :href="destino(slide)" rel="noopener">
          <picture>
            <source
              v-if="slide.imagemCelular"
              media="(max-width: 899px)"
              :srcset="slide.imagemCelular.src"
              :width="slide.imagemCelular.largura"
              :height="slide.imagemCelular.altura"
            />
            <img
              :src="slide.imagem.src"
              :width="slide.imagem.largura"
              :height="slide.imagem.altura"
              :alt="slide.imagem.alt"
              :fetchpriority="indice === 0 ? 'high' : undefined"
              :loading="indice === 0 ? undefined : 'lazy'"
            />
          </picture>
        </a>
      </template>
      <template #controles="{ anterior, proximo, irPara, indiceAtual, total }">
        <div v-if="total > 1" class="ts-banner__controles">
          <button
            class="ts-banner__seta"
            type="button"
            data-anterior
            aria-label="Promoção anterior"
            @click="anterior"
          >
            <svg aria-hidden="true"><use href="#i-chevron-left" /></svg>
          </button>
          <div class="ts-banner__pontos">
            <button
              v-for="(banner, indice) in loja.banners"
              :key="banner.imagem.src"
              class="ts-banner__ponto"
              type="button"
              :aria-label="`Ver promoção ${indice + 1}`"
              :aria-current="indice === indiceAtual ? 'true' : undefined"
              @click="irPara(indice)"
            />
          </div>
          <button
            class="ts-banner__seta"
            type="button"
            data-proximo
            aria-label="Próxima promoção"
            @click="proximo"
          >
            <svg aria-hidden="true"><use href="#i-chevron-right" /></svg>
          </button>
        </div>
      </template>
    </Carrossel>
  </section>
</template>
