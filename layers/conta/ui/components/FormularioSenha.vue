<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useConta } from '../composables/use-conta'
import { useEnvio } from '../composables/use-envio'

// T-1442 · REQ-14-12 (P14): trocar a senha pede a atual. Depois de trocada, os campos esvaziam.
const { trocarSenha } = useConta()
const { enviando, erros, falhaGeral, enviar } = useEnvio()
const dados = reactive({ senhaAtual: '', novaSenha: '', confirmacao: '' })
const mensagem = ref('')

async function aoEnviar(evento: Event): Promise<void> {
  mensagem.value = ''
  const resposta = await enviar(() => trocarSenha({ ...dados }), evento.target)
  if (!resposta) return
  mensagem.value = resposta.mensagem
  Object.assign(dados, { senhaAtual: '', novaSenha: '', confirmacao: '' })
}
</script>

<template>
  <form class="ts-form" novalidate @submit.prevent="aoEnviar">
    <p v-if="falhaGeral" class="ts-form__falha" role="alert">{{ falhaGeral }}</p>
    <Campo v-slot="controle" rotulo="Senha atual" :erro="erros.senhaAtual">
      <CampoDeSenha
        v-bind="controle"
        v-model="dados.senhaAtual"
        name="senhaAtual"
        autocomplete="current-password"
      />
    </Campo>
    <div class="ts-form__linha">
      <Campo v-slot="controle" rotulo="Nova senha" :erro="erros.novaSenha">
        <CampoDeSenha
          v-bind="controle"
          v-model="dados.novaSenha"
          name="novaSenha"
          autocomplete="new-password"
        />
      </Campo>
      <Campo v-slot="controle" rotulo="Repita a nova senha" :erro="erros.confirmacao">
        <CampoDeSenha
          v-bind="controle"
          v-model="dados.confirmacao"
          name="confirmacao"
          autocomplete="new-password"
        />
      </Campo>
    </div>
    <Botao type="submit" variante="acao" :carregando="enviando">Trocar senha</Botao>
    <p class="ts-form__sucesso" role="status">{{ mensagem }}</p>
  </form>
</template>
