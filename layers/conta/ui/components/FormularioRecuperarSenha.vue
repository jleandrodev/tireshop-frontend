<script setup lang="ts">
import { ref } from 'vue'
import { useConta } from '../composables/use-conta'
import { useEnvio } from '../composables/use-envio'

// T-1439 · REQ-14-09: pede o link de nova senha. A resposta é a mesma, exista ou não a conta.
const { recuperarSenha } = useConta()
const { enviando, erros, falhaGeral, enviar } = useEnvio()
const email = ref('')
const confirmacao = ref('')

async function aoEnviar(evento: Event): Promise<void> {
  confirmacao.value = ''
  const resposta = await enviar(() => recuperarSenha(email.value), evento.target)
  if (resposta) confirmacao.value = resposta.mensagem
}
</script>

<template>
  <form class="ts-form" novalidate @submit.prevent="aoEnviar">
    <p v-if="falhaGeral" class="ts-form__falha" role="alert">{{ falhaGeral }}</p>
    <Campo v-slot="controle" rotulo="E-mail da conta" :erro="erros.email">
      <input v-bind="controle" v-model="email" type="email" name="email" autocomplete="email" />
    </Campo>
    <Botao type="submit" variante="acao" class="ts-btn--block" :carregando="enviando">
      {{ enviando ? 'Enviando…' : 'Enviar instruções' }}
    </Botao>
    <p class="ts-form__sucesso" role="status">{{ confirmacao }}</p>
  </form>
</template>
