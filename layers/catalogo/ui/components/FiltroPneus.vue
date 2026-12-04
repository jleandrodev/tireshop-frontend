<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SelecaoDeBusca } from '../../application/resolver-busca'
import type { FiltroDeVeiculo, OpcoesDeVeiculo } from '../../domain/opcoes-de-veiculo'
import type { OpcoesDeMedida } from '../../domain/opcoes-de-medida'
import type { EstadoDaBuscaDeMedida, EstadoDosVeiculos } from '../composables/use-busca-pneu'

// T-0508/T-0509 · REQ-05-01, REQ-05-02, REQ-05-03, REQ-05-04, REQ-05-05, REQ-05-07, REQ-05-09,
// REQ-05-12: o filtro completo da busca por pneu, em abas (`Guias`, T-0110). Puramente de
// apresentação — `opcoes`/`estado`/`veiculos`/`estadoDeVeiculos` chegam por prop, `useBuscaPneu`
// (T-0507) é chamado pela página (T-0512), fora do escopo aqui.
// `estado === 'erro'` troca as abas de medida/aro (dependem da mesma `opcoes`) pela mensagem —
// a aba de veículo tem a própria falha isolada (REQ-05-12), tratada dentro de `PainelPorVeiculo`.
// `abaAtiva` (por `@mudar` do `Guias`) existe só para `PainelPorVeiculo` saber quando foi aberta
// a primeira vez — "os fabricantes só são pedidos quando a aba é aberta pela primeira vez".
const props = defineProps<{
  opcoes: OpcoesDeMedida | null
  estado: EstadoDaBuscaDeMedida
  veiculos?: OpcoesDeVeiculo | null
  estadoDeVeiculos?: EstadoDosVeiculos
  inicial?: { largura?: number; altura?: number; aro?: string }
  abaInicial?: 'medida' | 'aro'
  prefixo?: string
}>()

const emit = defineEmits<{
  buscar: [selecao: SelecaoDeBusca]
  tentarDeNovo: []
  carregarVeiculos: [filtro: FiltroDeVeiculo]
}>()

const GUIAS = [
  { id: 'medida', rotulo: 'Por medida', icone: 'ruler' },
  { id: 'aro', rotulo: 'Por aro', icone: 'circle' },
  { id: 'veiculo', rotulo: 'Por veículo', icone: 'car' },
] as const

// T-0512: `abaInicial` explícito (de `abaInicialDaBusca`, que só olha o tipo da categoria) é
// mais confiável que inferir de `inicial` sozinho — uma categoria de aro cujo slug não dá pra
// decodificar (aro com vírgula ou letra, ainda sem formato definido, ver Pendências) chegaria
// sem `inicial.aro`, e a inferência cairia errado pra "medida".
const guiaInicial = computed(
  () =>
    props.abaInicial ??
    (props.inicial?.aro !== undefined && props.inicial.largura === undefined ? 'aro' : 'medida'),
)

const abaAtiva = ref<string>(guiaInicial.value)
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
    <Guias
      v-else
      :guias="GUIAS"
      v-bind="{ ariaLabel: 'Como buscar' }"
      :guia-inicial="guiaInicial"
      @mudar="abaAtiva = $event"
    >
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
      <template #veiculo>
        <PainelPorVeiculo
          :veiculos="veiculos ?? null"
          :estado="estadoDeVeiculos ?? 'ocioso'"
          :ativo="abaAtiva === 'veiculo'"
          :prefixo="prefixo"
          @carregar="emit('carregarVeiculos', $event)"
          @buscar="emit('buscar', $event)"
        />
      </template>
    </Guias>
  </div>
</template>
