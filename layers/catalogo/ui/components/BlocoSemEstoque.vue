<script setup lang="ts">
import { formatarData, linkDoWhatsapp } from '#layers/shared'
import type { Produto } from '../../domain/produto'

// T-0429 · REQ-04-20, REQ-04-21 (RF-08): o cartão do produto sem estoque — sem preço, quantidade,
// Comprar nem CEP. Mostra "Sem estoque no momento", a previsão de chegada (data em
// `shared/formatacao`) e o lugar do Avise-me (encaixe padrão: o formulário é de Relacionamento).
// O link para as alternativas só aparece enquanto a seção existe (`alternativas`).
withDefaults(defineProps<{ produto: Produto; whatsapp: string | null; alternativas?: boolean }>(), {
  alternativas: true,
})
</script>

<template>
  <div class="ts-compra__sem-estoque">
    <p class="ts-compra__status"><Icone nome="info" />Sem estoque no momento</p>
    <p v-if="produto.previsaoChegada">
      Previsão de chegada: <strong>{{ formatarData(produto.previsaoChegada) }}</strong>. Deixe seu
      e-mail e avisamos assim que entrar.
    </p>
    <p v-else>Deixe seu e-mail e avisamos assim que entrar.</p>
    <slot />
    <p v-if="alternativas || whatsapp" class="ts-compra__kit">
      Enquanto isso,
      <template v-if="alternativas"
        >veja as <a class="ts-link" href="#alternativas">alternativas na mesma medida</a></template
      ><template v-if="alternativas && whatsapp"> ou </template
      ><template v-if="whatsapp"
        >fale no <a class="ts-link" :href="linkDoWhatsapp(whatsapp)">WhatsApp</a></template
      >.
    </p>
  </div>
</template>
