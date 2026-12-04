<script setup lang="ts">
import { computed } from 'vue'
import { rotas } from '#layers/shared'
import type { SelecaoDeBusca } from '../../application/resolver-busca'
import type { OpcoesDeMedida } from '../../domain/opcoes-de-medida'
import { useCascataDeMedida } from '../composables/use-cascata-de-medida'
import type { EstadoDaBuscaDeMedida } from '../composables/use-busca-pneu'

// T-0510 · REQ-05-10, REQ-05-12: a versão de uma linha do filtro, pra páginas fora da categoria
// (produto, políticas, Sobre nós — T-0512). Mesma cascata de `PainelPorMedida` (T-0508), via
// `useCascataDeMedida` ("Pronto quando": "sem duplicar regra") — só o template muda: rótulo só
// pra leitor de tela, ids com prefixo próprio (`c-*`, diferente do `m-*` do filtro completo, pra
// não repetir id quando os dois estão na mesma página). Puramente de apresentação, como os
// outros painéis — só emite `buscar`.
const props = defineProps<{
  opcoes: OpcoesDeMedida | null
  estado: EstadoDaBuscaDeMedida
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
} = useCascataDeMedida(() => props.opcoes)

function enviar(): void {
  const selecao = selecaoAtual()
  if (selecao) emit('buscar', selecao)
}
</script>

<template>
  <form class="ts-filtro-compacto" aria-label="Busca de pneus pela medida" @submit.prevent="enviar">
    <div class="ts-container ts-filtro-compacto__linha">
      <span class="ts-filtro-compacto__rotulo"
        ><Icone nome="ruler" />Encontre o pneu pela medida</span
      >
      <fieldset v-if="estado !== 'erro'" class="ts-filtro-compacto__campos">
        <legend class="ts-sr-only">Medida do pneu: largura, altura e aro</legend>
        <div class="ts-medida">
          <div class="ts-campo">
            <label class="ts-campo__rotulo ts-sr-only" :for="`${prefixo}c-largura`">Largura</label>
            <div class="ts-campo__caixa">
              <select
                :id="`${prefixo}c-largura`"
                v-model="largura"
                required
                :disabled="larguraTravada"
              >
                <option value="" disabled>225</option>
                <option
                  v-for="valor in opcoes?.larguras() ?? []"
                  :key="valor"
                  :value="String(valor)"
                >
                  {{ valor }}
                </option>
              </select>
            </div>
          </div>
          <span class="ts-medida__sep" aria-hidden="true">/</span>
          <div class="ts-campo">
            <label class="ts-campo__rotulo ts-sr-only" :for="`${prefixo}c-altura`">Altura</label>
            <div class="ts-campo__caixa">
              <select
                :id="`${prefixo}c-altura`"
                v-model="altura"
                required
                :disabled="alturaTravada"
              >
                <option value="" disabled>45</option>
                <option v-for="valor in alturas" :key="valor" :value="String(valor)">
                  {{ valor }}
                </option>
              </select>
            </div>
          </div>
          <span class="ts-medida__sep" aria-hidden="true">R</span>
          <div class="ts-campo">
            <label class="ts-campo__rotulo ts-sr-only" :for="`${prefixo}c-aro`">Aro</label>
            <div class="ts-campo__caixa">
              <select :id="`${prefixo}c-aro`" v-model="aro" required :disabled="aroTravada">
                <option value="" disabled>17</option>
                <option v-for="valor in aros" :key="valor" :value="valor">{{ valor }}</option>
              </select>
            </div>
          </div>
        </div>
      </fieldset>
      <Botao v-if="estado !== 'erro'" type="submit" variante="acao">Buscar pneus</Botao>
      <a class="ts-link ts-filtro-compacto__mais" :href="rotas.home({ ancora: 'conteudo' })"
        >Buscar por aro ou veículo</a
      >
    </div>
  </form>
</template>
