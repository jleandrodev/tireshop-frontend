<script setup lang="ts">
import { computed } from 'vue'
import { rotas } from '#layers/shared'
import type { SelecaoDeBusca } from '../../application/resolver-busca'
import type { OpcoesDeMedida } from '../../domain/opcoes-de-medida'
import { useCascataDeMedida } from '../composables/use-cascata-de-medida'

// T-0508 · REQ-05-01, REQ-05-02, REQ-05-03, REQ-05-04, REQ-05-09: puramente de apresentação
// (`opcoes` chega por prop — quem chama `useBuscaPneu` é a página, T-0512). A cascata largura →
// altura → aro é `useCascataDeMedida` (T-0510) — a mesma de `FiltroPneusCompacto`, sem duplicar.
const props = defineProps<{
  opcoes: OpcoesDeMedida | null
  inicial?: { largura?: number; altura?: number; aro?: string }
  prefixo?: string
}>()

const emit = defineEmits<{ buscar: [selecao: SelecaoDeBusca] }>()

const prefixo = computed(() => props.prefixo ?? '')
const {
  largura,
  altura,
  aro,
  alturas,
  aros,
  larguraTravada,
  alturaTravada,
  aroTravada,
  selecaoAtual,
} = useCascataDeMedida(() => props.opcoes, props.inicial)

function enviar(): void {
  const selecao = selecaoAtual()
  if (selecao) emit('buscar', selecao)
}
</script>

<template>
  <form @submit.prevent="enviar">
    <fieldset>
      <legend class="ts-sr-only">Medida do pneu: largura, altura e aro</legend>
      <div class="ts-medida">
        <div class="ts-campo">
          <label class="ts-campo__rotulo" :for="`${prefixo}m-largura`">Largura</label>
          <div class="ts-campo__caixa">
            <select
              :id="`${prefixo}m-largura`"
              v-model="largura"
              required
              :disabled="larguraTravada"
            >
              <option value="" disabled>225</option>
              <option v-for="valor in opcoes?.larguras() ?? []" :key="valor" :value="String(valor)">
                {{ valor }}
              </option>
            </select>
          </div>
        </div>
        <span class="ts-medida__sep" aria-hidden="true">/</span>
        <div class="ts-campo">
          <label class="ts-campo__rotulo" :for="`${prefixo}m-altura`">Altura</label>
          <div class="ts-campo__caixa">
            <select :id="`${prefixo}m-altura`" v-model="altura" required :disabled="alturaTravada">
              <option value="" disabled>45</option>
              <option v-for="valor in alturas" :key="valor" :value="String(valor)">
                {{ valor }}
              </option>
            </select>
          </div>
        </div>
        <span class="ts-medida__sep" aria-hidden="true">R</span>
        <div class="ts-campo">
          <label class="ts-campo__rotulo" :for="`${prefixo}m-aro`">Aro</label>
          <div class="ts-campo__caixa">
            <select :id="`${prefixo}m-aro`" v-model="aro" required :disabled="aroTravada">
              <option value="" disabled>17</option>
              <option v-for="valor in aros" :key="valor" :value="valor">
                {{ valor }}
              </option>
            </select>
          </div>
        </div>
      </div>
    </fieldset>
    <div class="ts-filtro__acoes">
      <a class="ts-link ts-filtro__ajuda" :href="rotas.home({ ancora: 'faq-medida' })"
        >Onde encontro a medida?</a
      >
      <Botao type="submit" variante="acao"> Buscar pneus </Botao>
    </div>
  </form>
</template>
