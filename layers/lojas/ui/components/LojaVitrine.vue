<script setup lang="ts">
import type { ProdutoResumo } from '#layers/catalogo'
import type { Loja } from '../../domain/loja'

// T-1221 · REQ-12-14, REQ-12-24: a vitrine "Ofertas da loja" (`loja.html.j2`), opcional — só com
// produtos (`loja.temVitrine()`). O contexto Lojas não monta o card: entrega cada produto e o
// WhatsApp da loja ao slot, e quem coloca o `CardProduto` de variante `loja` (Catálogo) é a
// página. Grade de 4 colunas no computador e 2 no celular (`ts-grade-produtos--loja`).
defineProps<{ loja: Loja }>()

defineSlots<{
  default: (props: { produto: ProdutoResumo; linkWhatsapp: string }) => unknown
}>()
</script>

<template>
  <section v-if="loja.temVitrine()" id="vitrine" class="ts-secao" aria-labelledby="t-vitrine">
    <div class="ts-container">
      <div class="ts-secao__cabeca">
        <div>
          <h2 id="t-vitrine" class="ts-secao__titulo">Ofertas da loja</h2>
          <p class="ts-secao__intro">
            Produtos em destaque na loja de {{ loja.cidade }}. Fale com a equipe para confirmar
            preço e estoque.
          </p>
        </div>
      </div>
      <div class="ts-grade-produtos ts-grade-produtos--loja">
        <template v-for="produto in loja.vitrine" :key="produto.id">
          <slot :produto="produto" :link-whatsapp="loja.linkWhatsapp()" />
        </template>
      </div>
    </div>
  </section>
</template>
