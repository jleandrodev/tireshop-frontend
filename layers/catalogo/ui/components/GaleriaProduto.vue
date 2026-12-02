<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Produto } from '../../domain/produto'
import { seloFrete } from '../../domain/produto-resumo'
import { caminhoDoSeloFrete } from '../selo-frete'

// T-0417 · REQ-04-02, REQ-04-03 (RT45): foto principal (640×569), miniaturas, selos e legenda,
// com as classes `ts-galeria*` do protótipo. Com giro 360°, abre nele (`abreNoGiro()` do
// domínio) e a foto comum fica na miniatura. O giro entra pelo encaixe `giro`, que por padrão é o
// `Giro360` (T-0418); `oculto` diz se ele está fora da vez. A imagem da primeira
// dobra (o giro ou, sem ele, a foto principal) não é `lazy` e tem `fetchpriority="high"` (T-1308).
const props = defineProps<{ produto: Produto }>()

type Vez = { tipo: 'giro' } | { tipo: 'foto'; indice: number }

const vez = ref<Vez>(props.produto.abreNoGiro() ? { tipo: 'giro' } : { tipo: 'foto', indice: 0 })

const fotoAtual = computed(() => {
  const indice = vez.value.tipo === 'foto' ? vez.value.indice : 0
  return props.produto.galeria[indice] ?? props.produto.galeria[0]!
})

const legenda = computed(() =>
  props.produto.giro360 ? 'Fotos reais do produto, em 360°.' : 'Imagem ilustrativa do fabricante.',
)

function eFoto(indice: number): boolean {
  return vez.value.tipo === 'foto' && vez.value.indice === indice
}
</script>

<template>
  <div class="ts-galeria">
    <div class="ts-galeria__palco">
      <slot v-if="produto.giro360" name="giro" :oculto="vez.tipo !== 'giro'">
        <Giro360 :giro="produto.giro360" :nome="produto.nome" :oculto="vez.tipo !== 'giro'" />
      </slot>
      <img
        class="ts-galeria__foto"
        :class="{ 'ts-galeria__foto--oculta': vez.tipo !== 'foto' }"
        :src="fotoAtual.src"
        :width="fotoAtual.largura"
        :height="fotoAtual.altura"
        :alt="fotoAtual.alt || produto.nome"
        :loading="produto.giro360 ? 'lazy' : undefined"
        :fetchpriority="produto.giro360 ? undefined : 'high'"
      />
      <div v-if="produto.promocao || produto.frete" class="ts-selos ts-galeria__selos">
        <span v-if="produto.promocao" class="ts-selo ts-selo--promo">Promoção</span>
        <img
          v-if="produto.frete"
          class="ts-selo-frete"
          :src="caminhoDoSeloFrete(produto.frete.regiao)"
          width="196"
          height="44"
          :alt="seloFrete(produto.resumo())"
        />
      </div>
    </div>
    <ul class="ts-galeria__miniaturas" aria-label="Imagens do produto">
      <li v-if="produto.giro360">
        <button
          type="button"
          class="ts-galeria__mini"
          :aria-pressed="vez.tipo === 'giro'"
          @click="vez = { tipo: 'giro' }"
        >
          <img
            :src="produto.giro360.quadros[0]"
            :width="produto.giro360.largura"
            :height="produto.giro360.altura"
            loading="lazy"
            alt="Giro 360°"
          />
          <span>360°</span>
        </button>
      </li>
      <li v-for="(imagem, indice) in produto.galeria" :key="imagem.src">
        <button
          type="button"
          class="ts-galeria__mini"
          :aria-pressed="eFoto(indice)"
          @click="vez = { tipo: 'foto', indice }"
        >
          <img
            :src="imagem.src"
            :width="imagem.largura"
            :height="imagem.altura"
            loading="lazy"
            :alt="produto.galeria.length > 1 ? `Foto ${indice + 1} do pneu` : 'Foto do pneu'"
          />
        </button>
      </li>
    </ul>
    <p class="ts-galeria__legenda">{{ legenda }}</p>
  </div>
</template>
