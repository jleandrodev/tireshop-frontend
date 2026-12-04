<script setup lang="ts">
import { nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import { Cep } from '../../domain/cep'
import type { ItemDaSimulacao } from '../../domain/portas'
import type { SimulacaoDeFrete, TipoDeEntrega } from '../../domain/simulacao-de-frete'
import { useEntrega } from '../composables/use-entrega'

// T-0422 · REQ-04-09 (RNF-08, RT68): prazo e frete pelo CEP, para os pneus que a página mandar —
// um produto (página de produto) ou o carrinho inteiro (T-1443). O campo mascara enquanto o cliente digita (`Cep.mascarar`); CEP incompleto
// mostra o erro, devolve o foco ao campo e não chama o caso de uso. O resultado é anunciado
// (`role="status"`). O CEP só vive neste componente: nada vai para `localStorage`,
// `sessionStorage` nem cookie. Mudar os itens depois de calcular limpa o resultado (o frete era
// de outro pedido). "Calcular" é o botão escuro (`ts-btn--ink`), não o verde de ação.
const props = withDefaults(
  defineProps<{
    itens: readonly ItemDaSimulacao[]
    /** Dito quando a API responde "a calcular" (no carrinho, "no carrinho" não faz sentido). */
    textoACalcular?: string
    textoFreteGratis?: string
    hrefComoFunciona?: string
    hrefPrazoDeEntrega?: string
  }>(),
  {
    textoACalcular: undefined,
    textoFreteGratis: undefined,
    hrefComoFunciona: undefined,
    hrefPrazoDeEntrega: undefined,
  },
)

const emit = defineEmits<{ calculado: [simulacao: SimulacaoDeFrete | null] }>()

const { simularFrete } = useEntrega()

const id = useId()
const campo = useTemplateRef<HTMLInputElement>('campo')
const cep = ref('')
const tipo = ref<TipoDeEntrega>('endereco')
const calculando = ref(false)
const resultado = ref('')
const erroDoCampo = ref('')
const erroGeral = ref('')

function aoDigitar(evento: Event): void {
  const alvo = evento.target as HTMLInputElement
  cep.value = Cep.mascarar(alvo.value)
  alvo.value = cep.value
}

function limpar(): void {
  resultado.value = ''
  erroDoCampo.value = ''
  erroGeral.value = ''
  emit('calculado', null)
}

watch(
  () => props.itens.map((item) => `${item.produtoId}:${item.quantidade}`).join(),
  () => limpar(),
)
watch(tipo, () => limpar())

async function calcular(): Promise<void> {
  if (calculando.value) return
  limpar()

  calculando.value = true
  try {
    const simulacao = await simularFrete({
      cep: cep.value,
      itens: props.itens,
      tipo: tipo.value,
    })
    if (simulacao.ok) {
      resultado.value = simulacao.valor.resumo(props.textoACalcular)
      emit('calculado', simulacao.valor)
      return
    }
    const erro = simulacao.erro
    if (erro.tipo === 'CepInvalido' || erro.tipo === 'CepNaoAtendido') {
      erroDoCampo.value = erro.mensagem
      await nextTick()
      campo.value?.focus()
      return
    }
    erroGeral.value =
      erro.tipo === 'ErroDeValidacao'
        ? (erro.campos[0]?.mensagem ?? 'Não deu para calcular agora.')
        : 'Não deu para calcular o frete agora.'
  } finally {
    calculando.value = false
  }
}
</script>

<template>
  <form class="ts-cep" novalidate @submit.prevent="calcular">
    <p class="ts-cep__titulo"><Icone nome="truck" />Prazo e frete pelo CEP</p>
    <div class="ts-cep__linha">
      <label class="ts-sr-only" :for="`${id}-cep`">CEP</label>
      <input
        :id="`${id}-cep`"
        ref="campo"
        class="ts-cep__campo"
        type="text"
        inputmode="numeric"
        autocomplete="postal-code"
        placeholder="00000-000"
        maxlength="9"
        :value="cep"
        :aria-invalid="erroDoCampo ? 'true' : 'false'"
        :aria-describedby="erroDoCampo ? `${id}-erro` : undefined"
        @input="aoDigitar"
      />
      <button
        class="ts-btn ts-btn--ink"
        type="submit"
        :disabled="calculando"
        :aria-busy="calculando"
      >
        {{ calculando ? 'Calculando…' : 'Calcular' }}
      </button>
    </div>
    <p v-if="erroDoCampo" :id="`${id}-erro`" class="ts-cep__erro">{{ erroDoCampo }}</p>
    <p class="ts-cep__resultado" role="status">{{ resultado }}</p>
    <p v-if="erroGeral" class="ts-cep__erro">
      {{ erroGeral }}
      <button class="ts-btn ts-btn--outline" type="button" @click="calcular">Tentar de novo</button>
    </p>
    <fieldset class="ts-cep__opcoes">
      <legend class="ts-sr-only">Onde receber</legend>
      <label
        ><input v-model="tipo" type="radio" :name="`${id}-entrega`" value="endereco" /> Receber em
        casa ou no trabalho</label
      >
      <label
        ><input v-model="tipo" type="radio" :name="`${id}-entrega`" value="oficina" /> Montar em uma
        oficina conveniada
        <a v-if="hrefComoFunciona" class="ts-link" :href="hrefComoFunciona"
          >(como funciona)</a
        ></label
      >
    </fieldset>
    <p class="ts-cep__nota">
      <template v-if="textoFreteGratis">{{ textoFreteGratis }}. </template>Prazo em dias úteis, a
      partir da liberação do pedido.
      <a v-if="hrefPrazoDeEntrega" class="ts-link" :href="hrefPrazoDeEntrega">Prazo de entrega</a>
    </p>
  </form>
</template>
