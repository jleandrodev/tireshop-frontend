<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import { rotas } from '#layers/shared'
import type { Totais } from '../../domain/carrinho'

// T-1444, T-1445 · REQ-14-13, REQ-14-15 (P07, bloco 5): o resumo do pedido, só com valores que a
// API mandou. O checkout é de outro sistema: com a URL configurada, "Finalizar compra" leva a
// ela; sem URL (demonstração), o botão diz a verdade e oferece o WhatsApp.
const props = withDefaults(
  defineProps<{
    totais?: Totais
    quantidade: number
    urlDoCheckout: string
    frete?: { readonly valor: string; readonly prazo: string } | null
    hrefWhatsapp?: string
    atualizando?: boolean
  }>(),
  { totais: undefined, frete: null, hrefWhatsapp: undefined, atualizando: false },
)

// T-1710: quem mede o início do pagamento é a página.
const emit = defineEmits<{ iniciar: [] }>()

const avisando = ref(false)
const aviso = useTemplateRef<HTMLElement>('aviso')

async function finalizar(): Promise<void> {
  if (props.urlDoCheckout) return
  avisando.value = true
  await nextTick()
  aviso.value?.focus()
}

defineExpose({ finalizar })
</script>

<template>
  <section class="ts-resumo" aria-labelledby="t-resumo">
    <h2 id="t-resumo">Resumo do pedido</h2>
    <div
      class="ts-resumo__valores"
      :class="{ 'ts-resumo__valores--desatualizados': atualizando }"
      :aria-busy="atualizando ? 'true' : undefined"
      data-totais
    >
      <dl>
        <div>
          <dt>Pneus</dt>
          <dd class="ts-num">{{ quantidade }}</dd>
        </div>
        <div>
          <dt>Frete</dt>
          <dd v-if="frete">
            <strong>{{ frete.valor }}</strong>
            <span>{{ frete.prazo }}</span>
          </dd>
          <dd v-else>Calcule pelo CEP</dd>
        </div>
      </dl>
      <template v-if="totais">
        <p class="ts-resumo__total">
          <span>Total à vista</span>
          <strong class="ts-num">{{ totais.aVista.formatar() }}</strong>
        </p>
        <p class="ts-resumo__parcelado">
          no Pix ou boleto. Ou <strong>{{ totais.parcelado.total.formatar() }}</strong> em até
          {{ totais.parcelado.parcelas }}x de {{ totais.parcelado.valorParcela.formatar() }} sem
          juros.
        </p>
      </template>
    </div>
    <a
      v-if="urlDoCheckout"
      class="ts-btn ts-btn--acao ts-btn--block"
      :href="urlDoCheckout"
      @click="emit('iniciar')"
    >
      Finalizar compra
    </a>
    <button
      v-else
      type="button"
      class="ts-btn ts-btn--acao ts-btn--block"
      @click="(emit('iniciar'), finalizar())"
    >
      Finalizar compra
    </button>
    <div v-if="avisando" ref="aviso" class="ts-resumo__aviso" role="status" tabindex="-1">
      <p>
        Neste ambiente de demonstração, o pagamento online ainda não está ligado.
        <a v-if="hrefWhatsapp" class="ts-link" :href="hrefWhatsapp">Feche a compra pelo WhatsApp</a>
      </p>
    </div>
    <NuxtLink class="ts-btn ts-btn--outline ts-btn--block" :to="rotas.home()">
      Continuar comprando
    </NuxtLink>
  </section>
</template>
