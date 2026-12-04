<script setup lang="ts">
import { reactive } from 'vue'
import { rotas, useMedicao } from '#layers/shared'
import { mascararCpf } from '../../domain/cpf'
import { useEnvio } from '../composables/use-envio'
import { useSessao } from '../composables/use-sessao'

// T-1439 · REQ-14-09 (P10): cadastro de pessoa física. Criada a conta, a pessoa já está nela.
// T-1712 · REQ-17-03
const medidor = useMedicao()
const emit = defineEmits<{ entrou: [] }>()

const { cadastrar } = useSessao()
const { enviando, erros, falhaGeral, enviar } = useEnvio()
const dados = reactive({ nome: '', email: '', cpf: '', telefone: '', senha: '' })

function aoDigitarCpf(evento: Event): void {
  const alvo = evento.target as HTMLInputElement
  dados.cpf = mascararCpf(alvo.value)
  alvo.value = dados.cpf
}

async function aoEnviar(evento: Event): Promise<void> {
  const sessao = await enviar(() => cadastrar({ ...dados }), evento.target)
  if (!sessao) return
  medidor.registrar({ nome: 'sign_up', method: 'email' })
  emit('entrou')
}
</script>

<template>
  <form class="ts-form" novalidate @submit.prevent="aoEnviar">
    <p v-if="falhaGeral" class="ts-form__falha" role="alert">{{ falhaGeral }}</p>
    <Campo v-slot="controle" rotulo="Nome completo" :erro="erros.nome">
      <input v-bind="controle" v-model="dados.nome" type="text" name="nome" autocomplete="name" />
    </Campo>
    <Campo v-slot="controle" rotulo="E-mail" :erro="erros.email">
      <input
        v-bind="controle"
        v-model="dados.email"
        type="email"
        name="email"
        autocomplete="email"
      />
    </Campo>
    <div class="ts-form__linha">
      <Campo v-slot="controle" rotulo="CPF" :erro="erros.cpf">
        <input
          v-bind="controle"
          :value="dados.cpf"
          type="text"
          name="cpf"
          inputmode="numeric"
          maxlength="14"
          placeholder="000.000.000-00"
          @input="aoDigitarCpf"
        />
      </Campo>
      <Campo v-slot="controle" rotulo="Telefone com DDD" :erro="erros.telefone">
        <input
          v-bind="controle"
          v-model="dados.telefone"
          type="tel"
          name="telefone"
          autocomplete="tel-national"
        />
      </Campo>
    </div>
    <Campo
      v-slot="controle"
      rotulo="Crie uma senha (8 caracteres, letras e números)"
      :erro="erros.senha"
    >
      <CampoDeSenha
        v-bind="controle"
        v-model="dados.senha"
        name="senha"
        autocomplete="new-password"
      />
    </Campo>
    <Botao type="submit" variante="acao" class="ts-btn--block" :carregando="enviando">
      {{ enviando ? 'Criando a conta…' : 'Criar conta' }}
    </Botao>
    <p class="ts-form__nota">
      Cadastro só para pessoa física. Veja a
      <a class="ts-link" :href="rotas.politica('privacidade')">Política de Privacidade</a>.
    </p>
  </form>
</template>
