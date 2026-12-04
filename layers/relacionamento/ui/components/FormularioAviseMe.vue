<script setup lang="ts">
import { useMedicao } from '#layers/shared'
import { nextTick, ref, useId, useTemplateRef } from 'vue'
import { Email } from '../../domain/email'
import { useRelacionamento } from '../composables/use-relacionamento'

// T-0423 · REQ-04-20, REQ-04-21 (RNF-08): o aviso de chegada do produto sem estoque. Valida com o
// mesmo `Email.de` do domínio antes de chamar o caso de uso; o erro fica ligado ao campo
// (`aria-describedby`) e a confirmação da API é anunciada (`role="status"`). Erro de rede mantém
// o e-mail digitado e oferece "Tentar de novo". Nada vai para o armazenamento do navegador. O
// botão é o verde de ação (confirmar, ADR 0006). Recebe só o código do produto.
// T-1712 · REQ-17-03: o envio aceito conta como contato; nada do que foi digitado vai junto.
const medidor = useMedicao()
const props = defineProps<{ produtoId: string }>()

const { pedirAviso } = useRelacionamento()

const id = useId()
const campo = useTemplateRef<HTMLInputElement>('campo')
const email = ref('')
const enviando = ref(false)
const confirmacao = ref('')
const erroDoCampo = ref('')
const erroGeral = ref('')

async function focarCampo(): Promise<void> {
  await nextTick()
  campo.value?.focus()
}

async function enviar(): Promise<void> {
  if (enviando.value) return
  erroDoCampo.value = ''
  erroGeral.value = ''

  const local = Email.de(email.value)
  if (!local.ok) {
    erroDoCampo.value = local.erro.motivo
    await focarCampo()
    return
  }

  enviando.value = true
  try {
    const resultado = await pedirAviso({ produtoId: props.produtoId, email: email.value })
    if (resultado.ok) {
      medidor.registrar({ nome: 'generate_lead', formulario: 'avise_me' })
      confirmacao.value = resultado.valor.mensagem
      email.value = ''
      return
    }
    if (resultado.erro.tipo === 'EmailInvalido') {
      erroDoCampo.value = resultado.erro.motivo
      await focarCampo()
      return
    }
    erroGeral.value = 'Não deu para registrar o aviso agora.'
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <form class="ts-avise" novalidate @submit.prevent="enviar">
    <label class="ts-sr-only" :for="`${id}-email`">Seu e-mail</label>
    <input
      :id="`${id}-email`"
      ref="campo"
      v-model="email"
      type="email"
      placeholder="seu@email.com"
      autocomplete="email"
      :aria-invalid="erroDoCampo ? 'true' : 'false'"
      :aria-describedby="erroDoCampo ? `${id}-erro` : undefined"
    />
    <Botao type="submit" variante="acao" :carregando="enviando">Avise-me</Botao>
    <p v-if="erroDoCampo" :id="`${id}-erro`" class="ts-avise__erro">{{ erroDoCampo }}</p>
    <p v-if="erroGeral" class="ts-avise__erro">
      {{ erroGeral }}
      <Botao type="button" @click="enviar">Tentar de novo</Botao>
    </p>
    <p role="status">{{ confirmacao }}</p>
  </form>
</template>
