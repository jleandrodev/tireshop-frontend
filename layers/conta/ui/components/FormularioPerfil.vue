<script setup lang="ts">
import { reactive, ref } from 'vue'
import { formatarTelefone } from '#layers/shared'
import type { Perfil } from '../../domain/cliente'
import { useConta } from '../composables/use-conta'
import { useEnvio } from '../composables/use-envio'

// T-1442 · REQ-14-12 (P14): nome, e-mail e telefone; o CPF aparece mascarado e não muda.
const props = defineProps<{ perfil: Perfil }>()
const emit = defineEmits<{ salvo: [perfil: Perfil] }>()

const { salvarPerfil } = useConta()
const { enviando, erros, falhaGeral, enviar } = useEnvio()
const dados = reactive({
  nome: props.perfil.nome,
  email: props.perfil.email,
  telefone: formatarTelefone(props.perfil.telefone),
})
const confirmacao = ref('')

async function aoEnviar(evento: Event): Promise<void> {
  confirmacao.value = ''
  const perfil = await enviar(() => salvarPerfil({ ...dados }), evento.target)
  if (!perfil) return
  confirmacao.value = 'Dados salvos.'
  emit('salvo', perfil)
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
      <Campo v-slot="controle" rotulo="Telefone com DDD" :erro="erros.telefone">
        <input
          v-bind="controle"
          v-model="dados.telefone"
          type="tel"
          name="telefone"
          autocomplete="tel-national"
        />
      </Campo>
      <Campo v-slot="controle" rotulo="CPF (não muda)">
        <input v-bind="controle" :value="perfil.cpfMascarado" type="text" readonly />
      </Campo>
    </div>
    <Botao type="submit" variante="acao" :carregando="enviando">Salvar dados</Botao>
    <p class="ts-form__sucesso" role="status">{{ confirmacao }}</p>
  </form>
</template>
