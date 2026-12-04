<script setup lang="ts">
import { onMounted } from 'vue'
import { useMedicao } from '#layers/shared'
import type { Banner } from '../../domain/pagina-inicial'

// T-0907 · REQ-09-01, REQ-09-02, REQ-09-18 (spec 09, seção 6): as campanhas da primeira dobra,
// com a marcação do protótipo (`partials/banner.html.j2`, classes `ts-banner*`) sobre o
// `Carrossel` de shared/ui. Só troca por ação do usuário (setas, pontos, arraste, teclado no
// trilho): não há `setInterval` nem rotação automática aqui. Arte própria por tela (`picture`,
// celular até 899 px); o texto da campanha vai no `alt`. O primeiro banner carrega com
// prioridade; os outros são preguiçosos. Com um banner só, não há controles.
const props = defineProps<{ banners: readonly Banner[] }>()

// T-1711 · REQ-17-03: a primeira campanha, vista ao abrir, e a campanha tocada.
const medidor = useMedicao()
function medir(nome: 'view_promotion' | 'select_promotion', banner: Banner): void {
  medidor.registrar({
    nome,
    ecommerce: { promotion_id: banner.id, promotion_name: banner.titulo },
  })
}
onMounted(() => {
  if (props.banners[0]) medir('view_promotion', props.banners[0])
})

function atributosDoSlide(total: number) {
  return (indice: number): Record<string, string> => ({
    role: 'group',
    'aria-roledescription': 'slide',
    'aria-label': `${indice + 1} de ${total}`,
  })
}
</script>

<template>
  <section
    v-if="banners.length"
    class="ts-banner"
    aria-roledescription="carrossel"
    aria-label="Campanhas"
  >
    <Carrossel
      :slides="banners"
      tag-trilho="div"
      classe-raiz="ts-banner__carrossel"
      classe-trilho="ts-banner__trilho"
      classe-item="ts-banner__slide"
      :atributos-do-item="atributosDoSlide(banners.length)"
    >
      <template #slide="{ slide, indice }">
        <component
          :is="slide.href ? 'a' : 'div'"
          :href="slide.href ?? undefined"
          @click="slide.href && medir('select_promotion', slide)"
        >
          <picture>
            <source
              media="(max-width: 899px)"
              :srcset="slide.imagens.celular.src"
              :width="slide.imagens.celular.largura"
              :height="slide.imagens.celular.altura"
            />
            <img
              :src="slide.imagens.computador.src"
              :width="slide.imagens.computador.largura"
              :height="slide.imagens.computador.altura"
              :alt="slide.imagens.computador.alt"
              :fetchpriority="indice === 0 ? 'high' : undefined"
              :loading="indice === 0 ? undefined : 'lazy'"
            />
          </picture>
        </component>
      </template>
      <template #controles="{ anterior, proximo, irPara, indiceAtual, total }">
        <div v-if="total > 1" class="ts-banner__controles">
          <button
            class="ts-banner__seta"
            type="button"
            aria-label="Campanha anterior"
            @click="anterior"
          >
            <svg aria-hidden="true"><use href="#i-chevron-left" /></svg>
          </button>
          <div class="ts-banner__pontos">
            <button
              v-for="(banner, indice) in banners"
              :key="banner.id"
              class="ts-banner__ponto"
              type="button"
              :aria-label="`Ver campanha ${indice + 1}`"
              :aria-current="indice === indiceAtual ? 'true' : undefined"
              @click="irPara(indice)"
            />
          </div>
          <button
            class="ts-banner__seta"
            type="button"
            aria-label="Próxima campanha"
            @click="proximo"
          >
            <svg aria-hidden="true"><use href="#i-chevron-right" /></svg>
          </button>
        </div>
      </template>
    </Carrossel>
  </section>
</template>
