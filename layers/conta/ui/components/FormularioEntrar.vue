<script setup lang="ts">
import { reactive } from 'vue'
import { rotas, useMedicao } from '#layers/shared'
import { useEnvio } from '../composables/use-envio'
import { useSessao } from '../composables/use-sessao'

// T-1439 · REQ-14-09 (P10): e-mail e senha. A recusa não diz qual dos dois está errado.
// T-1712 · REQ-17-03
const medidor = useMedicao()
const emit = defineEmits<{ entrou: [] }>()

const { entrar } = useSessao()
const { enviando, erros, falhaGeral, enviar } = useEnvio()
const dados = reactive({ email: '', senha: '' })

async function aoEnviar(evento: Event): Promise<void> {
  const sessao = await enviar(() => entrar({ ...dados }), evento.target)
  if (!sessao) return
  medidor.registrar({ nome: 'login', method: 'email' })
  emit('entrou')
}
</script>

<template>
  <div>
    <form class="ts-form" novalidate @submit.prevent="aoEnviar">
      <p v-if="falhaGeral" class="ts-form__falha" role="alert">{{ falhaGeral }}</p>
      <Campo v-slot="controle" rotulo="E-mail" :erro="erros.email">
        <input
          v-bind="controle"
          v-model="dados.email"
          type="email"
          name="email"
          autocomplete="username"
          inputmode="email"
        />
      </Campo>
      <Campo v-slot="controle" rotulo="Senha" :erro="erros.senha">
        <CampoDeSenha
          v-bind="controle"
          v-model="dados.senha"
          name="senha"
          autocomplete="current-password"
        />
      </Campo>
      <NuxtLink class="ts-link ts-form__link" :to="rotas.recuperarSenha()">
        Esqueci a senha
      </NuxtLink>
      <Botao type="submit" variante="acao" class="ts-btn--block" :carregando="enviando">
        {{ enviando ? 'Entrando…' : 'Entrar' }}
      </Botao>
    </form>
  </div>
</template>
