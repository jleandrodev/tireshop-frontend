<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { rotas } from '#layers/shared'
import type { SelecaoDeBusca } from '../../application/resolver-busca'
import type { FiltroDeVeiculo, OpcoesDeVeiculo } from '../../domain/opcoes-de-veiculo'
import type { Medida } from '../../domain/medida'
import type { EstadoDosVeiculos } from '../composables/use-busca-pneu'

// T-0509 · REQ-05-05, REQ-05-12 (contrato em proposta): marca → modelo → versão → medida, só de
// apresentação (mesmo padrão de `PainelPorMedida`/`PainelPorAro`, T-0508) — quem chama
// `useBuscaPneu().carregarVeiculos` é a página (T-0512); este painel só emite `carregar` com o
// filtro e espera `veiculos` voltar atualizado por prop. A falha é isolada desta aba (REQ-05-12,
// "a falha da aba de veículo não afeta as outras abas") — por isso trata o próprio `erro`, ao
// contrário de `FiltroPneus` (que troca medida+aro pela mensagem juntos, mesma fonte de dados).
const props = defineProps<{
  veiculos: OpcoesDeVeiculo | null
  estado: EstadoDosVeiculos
  ativo: boolean
  prefixo?: string
}>()

const emit = defineEmits<{
  carregar: [filtro: FiltroDeVeiculo]
  buscar: [selecao: SelecaoDeBusca]
}>()

const prefixo = computed(() => props.prefixo ?? '')

// `tentarDeNovo` (REQ-05-12) repete o ÚLTIMO filtro pedido, não sempre o inicial — a falha pode
// ter acontecido pedindo os modelos ou as versões, não só os fabricantes.
const ultimoFiltroPedido = ref<FiltroDeVeiculo>({})

function pedir(filtro: FiltroDeVeiculo): void {
  ultimoFiltroPedido.value = filtro
  emit('carregar', filtro)
}

const marca = ref('')
const modelo = ref('')
const versaoEscolhida = ref('')
const medidaEscolhida = ref('')

function chaveDeVersao(versao: { versao: string; ano: string }): string {
  return `${versao.versao} · ${versao.ano}`
}

const versoes = computed(() => props.veiculos?.versoes ?? [])

// `veiculos` (T-0507 · `useBuscaPneu`) não se limpa sozinho quando o filtro muda: enquanto a
// resposta nova não chega, `modelos`/`versoes` continuam sendo os da escolha ANTERIOR. Sem isto,
// trocar a marca deixaria o Modelo antigo selecionável por um instante com dados de outro
// fabricante — por isso o painel marca "desatualizado" na hora da troca (não só quando a
// resposta nova chega) e só limpa a marca quando `veiculos` muda de verdade.
const modelosDesatualizados = ref(false)
const versoesDesatualizadas = ref(false)

watch(marca, (valor, anterior) => {
  modelo.value = ''
  versaoEscolhida.value = ''
  medidaEscolhida.value = ''
  if (anterior !== '') modelosDesatualizados.value = true
  if (valor !== '') pedir({ fabricante: valor })
})

watch(modelo, (valor, anterior) => {
  versaoEscolhida.value = ''
  medidaEscolhida.value = ''
  if (anterior !== '') versoesDesatualizadas.value = true
  if (valor !== '') pedir({ fabricante: marca.value, modelo: valor })
})

watch(versaoEscolhida, (chave) => {
  const versao = versoes.value.find((v) => chaveDeVersao(v) === chave)
  medidaEscolhida.value = versao?.medidas.length === 1 ? versao.medidas[0]!.rotulo : ''
})

watch(
  () => props.veiculos,
  () => {
    modelosDesatualizados.value = false
    versoesDesatualizadas.value = false
  },
)

let fabricantesJaPedidos = false
watch(
  () => props.ativo,
  (ativo) => {
    if (ativo && !fabricantesJaPedidos) {
      fabricantesJaPedidos = true
      pedir({})
    }
  },
  { immediate: true },
)

const marcaTravada = computed(() => !props.veiculos)
const modeloTravado = computed(
  () => marca.value === '' || !props.veiculos?.modelos || modelosDesatualizados.value,
)
const versaoTravada = computed(
  () => modelo.value === '' || !props.veiculos?.versoes || versoesDesatualizadas.value,
)
const medidaTravada = computed(() => versaoEscolhida.value === '')

function medidaPorRotulo(rotulo: string): Medida | undefined {
  for (const versao of versoes.value) {
    const medida = versao.medidas.find((m) => m.rotulo === rotulo)
    if (medida) return medida
  }
  return undefined
}

function enviar(): void {
  const medida = medidaPorRotulo(medidaEscolhida.value)
  if (!medida) return
  emit('buscar', { largura: medida.largura, altura: medida.altura, aro: medida.aro })
}
</script>

<template>
  <div v-if="estado === 'erro'">
    <p>Não foi possível carregar os veículos.</p>
    <button type="button" @click="pedir(ultimoFiltroPedido)">Tentar de novo</button>
  </div>
  <form v-else @submit.prevent="enviar">
    <fieldset>
      <legend class="ts-sr-only">Busca pelo veículo</legend>
      <div class="ts-grade-campos">
        <div class="ts-campo ts-campo--texto">
          <label class="ts-campo__rotulo" :for="`${prefixo}v-marca`">Marca</label>
          <div class="ts-campo__caixa">
            <select :id="`${prefixo}v-marca`" v-model="marca" required :disabled="marcaTravada">
              <option value="" disabled>Escolha</option>
              <option v-for="valor in veiculos?.fabricantes ?? []" :key="valor" :value="valor">
                {{ valor }}
              </option>
            </select>
          </div>
        </div>
        <div class="ts-campo ts-campo--texto">
          <label class="ts-campo__rotulo" :for="`${prefixo}v-modelo`">Modelo</label>
          <div class="ts-campo__caixa">
            <select :id="`${prefixo}v-modelo`" v-model="modelo" required :disabled="modeloTravado">
              <option value="" disabled>—</option>
              <option v-for="valor in veiculos?.modelos ?? []" :key="valor" :value="valor">
                {{ valor }}
              </option>
            </select>
          </div>
        </div>
        <div class="ts-campo ts-campo--texto">
          <label class="ts-campo__rotulo" :for="`${prefixo}v-versao`">Versão e ano</label>
          <div class="ts-campo__caixa">
            <select
              :id="`${prefixo}v-versao`"
              v-model="versaoEscolhida"
              required
              :disabled="versaoTravada"
            >
              <option value="" disabled>—</option>
              <option
                v-for="versao in versoes"
                :key="chaveDeVersao(versao)"
                :value="chaveDeVersao(versao)"
              >
                {{ chaveDeVersao(versao) }}
              </option>
            </select>
          </div>
        </div>
        <div class="ts-campo ts-campo--texto">
          <label class="ts-campo__rotulo" :for="`${prefixo}v-medida`">Medida</label>
          <div class="ts-campo__caixa">
            <select
              :id="`${prefixo}v-medida`"
              v-model="medidaEscolhida"
              required
              :disabled="medidaTravada"
            >
              <option value="" disabled>—</option>
              <option
                v-for="medida in versoes.find((v) => chaveDeVersao(v) === versaoEscolhida)
                  ?.medidas ?? []"
                :key="medida.rotulo"
                :value="medida.rotulo"
              >
                {{ medida.rotulo }}
              </option>
            </select>
          </div>
        </div>
      </div>
    </fieldset>
    <p v-if="veiculos" class="ts-aviso"><Icone nome="info" />{{ veiculos.aviso }}</p>
    <div class="ts-filtro__acoes">
      <a class="ts-link ts-filtro__ajuda" :href="rotas.home({ ancora: 'faq-medida' })"
        >Onde encontro a medida?</a
      >
      <Botao type="submit" variante="acao">Buscar pneus</Botao>
    </div>
  </form>
</template>
