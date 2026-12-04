<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { rotas } from '#layers/shared'
import type { SelecaoDeBusca } from '../../application/resolver-busca'
import type { OpcoesDeMedida } from '../../domain/opcoes-de-medida'

// T-0508 · REQ-05-02, REQ-05-04, REQ-05-09: atalho pra quem só sabe o aro — depois do aro, ainda
// precisa de uma largura/altura (`OpcoesDeMedida.medidasDoAro`, T-0501) porque um aro tem dezenas
// de medidas. O par largura/altura vira um valor só no select (`"225/45"`), desfeito em `enviar`.
const props = defineProps<{
  opcoes: OpcoesDeMedida | null
  inicial?: { aro?: string }
  prefixo?: string
}>()

const emit = defineEmits<{ buscar: [selecao: SelecaoDeBusca] }>()

const prefixo = computed(() => props.prefixo ?? '')
const aro = ref(props.inicial?.aro ?? '')
const parDeMedida = ref('')

watch(aro, () => {
  parDeMedida.value = ''
})

const medidas = computed(() =>
  aro.value !== '' ? (props.opcoes?.medidasDoAro(aro.value) ?? []) : [],
)
const semMedidaNesteAro = computed(() => aro.value !== '' && medidas.value.length === 0)

const aroTravado = computed(() => !props.opcoes)
const medidaTravada = computed(() => !props.opcoes || aro.value === '')

const placeholderDeMedida = computed(() => {
  if (aro.value === '') return 'Escolha o aro primeiro'
  if (semMedidaNesteAro.value) return 'Sem medidas neste aro'
  return 'Escolha'
})

function enviar(): void {
  if (aro.value === '' || parDeMedida.value === '') return
  const [larguraTexto, alturaTexto] = parDeMedida.value.split('/')
  emit('buscar', { largura: Number(larguraTexto), altura: Number(alturaTexto), aro: aro.value })
}
</script>

<template>
  <form @submit.prevent="enviar">
    <fieldset>
      <legend class="ts-sr-only">Busca pelo aro</legend>
      <div class="ts-grade-campos ts-grade-campos--aro">
        <div class="ts-campo ts-campo--texto">
          <label class="ts-campo__rotulo" :for="`${prefixo}a-aro`">Aro</label>
          <div class="ts-campo__caixa">
            <select :id="`${prefixo}a-aro`" v-model="aro" required :disabled="aroTravado">
              <option value="" disabled>Escolha</option>
              <option v-for="valor in opcoes?.aros() ?? []" :key="valor" :value="valor">
                Aro {{ valor }}
              </option>
            </select>
          </div>
        </div>
        <div class="ts-campo ts-campo--texto">
          <label class="ts-campo__rotulo" :for="`${prefixo}a-medida`">Largura / altura</label>
          <div class="ts-campo__caixa">
            <select
              :id="`${prefixo}a-medida`"
              v-model="parDeMedida"
              required
              :disabled="medidaTravada"
            >
              <option value="" disabled>
                {{ placeholderDeMedida }}
              </option>
              <option
                v-for="medida in medidas"
                :key="`${medida.largura}/${medida.altura}`"
                :value="`${medida.largura}/${medida.altura}`"
              >
                {{ medida.largura }}/{{ medida.altura }}
              </option>
            </select>
          </div>
        </div>
      </div>
    </fieldset>
    <p class="ts-aviso">
      <Icone nome="info" />
      Um mesmo aro tem dezenas de medidas. Por isso, depois do aro, escolha a largura e a altura.
    </p>
    <div class="ts-filtro__acoes">
      <a class="ts-link ts-filtro__ajuda" :href="rotas.home({ ancora: 'faq-medida' })"
        >Onde encontro a medida?</a
      >
      <Botao type="submit" variante="acao"> Buscar pneus </Botao>
    </div>
  </form>
</template>
