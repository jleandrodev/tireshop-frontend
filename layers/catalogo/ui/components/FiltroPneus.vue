<script setup lang="ts">
import { computed } from 'vue'
import type { SelecaoDeBusca } from '../../application/resolver-busca'
import type { OpcoesDeMedida } from '../../domain/opcoes-de-medida'
import type { EstadoDaBuscaDeMedida } from '../composables/use-busca-pneu'

// T-0508 · REQ-05-01, REQ-05-02, REQ-05-03, REQ-05-04, REQ-05-07, REQ-05-09, REQ-05-12: o filtro
// completo da busca por pneu, em abas (`Guias`, T-0110). Puramente de apresentação — `opcoes` e
// `estado` chegam por prop, `useBuscaPneu` (T-0507) é chamado pela página (T-0512), fora do
// escopo aqui. "Por veículo" é só a aba (sem painel: `PainelPorVeiculo` é da T-0509).
// `estado === 'erro'` troca as abas inteiras pela mensagem — sem `opcoes`, nenhum dos três modos
// funciona, mesma mensagem da T-0505/REQ-05-12 ("Não foi possível carregar as medidas.").
const props = defineProps<{
  opcoes: OpcoesDeMedida | null
  estado: EstadoDaBuscaDeMedida
  inicial?: { largura?: number; altura?: number; aro?: string }
  prefixo?: string
}>()

const emit = defineEmits<{
  buscar: [selecao: SelecaoDeBusca]
  tentarDeNovo: []
}>()

const GUIAS = [
  { id: 'medida', rotulo: 'Por medida' },
  { id: 'aro', rotulo: 'Por aro' },
  { id: 'veiculo', rotulo: 'Por veículo' },
] as const

const guiaInicial = computed(() =>
  props.inicial?.aro !== undefined && props.inicial.largura === undefined ? 'aro' : 'medida',
)
</script>

<template>
  <div class="ts-filtro" data-filtro>
    <div class="ts-filtro__cabeca">
      <p class="ts-filtro__titulo">Encontre o pneu pela medida</p>
      <p class="ts-filtro__sub">
        Busque pela medida gravada na lateral do pneu, pelo aro ou pelo seu veículo.
      </p>
    </div>

    <template v-if="estado === 'erro'">
      <p>Não foi possível carregar as medidas.</p>
      <button type="button" @click="emit('tentarDeNovo')">Tentar de novo</button>
    </template>
    <Guias v-else :guias="GUIAS" v-bind="{ ariaLabel: 'Como buscar' }" :guia-inicial="guiaInicial">
      <template #medida>
        <PainelPorMedida
          :opcoes="opcoes"
          :inicial="inicial"
          :prefixo="prefixo"
          @buscar="emit('buscar', $event)"
        />
      </template>
      <template #aro>
        <PainelPorAro
          :opcoes="opcoes"
          :inicial="inicial"
          :prefixo="prefixo"
          @buscar="emit('buscar', $event)"
        />
      </template>
    </Guias>
  </div>
</template>
