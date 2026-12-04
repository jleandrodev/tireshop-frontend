<script setup lang="ts">
import { reactive } from 'vue'
import {
  cepFormatado,
  UFS,
  type DadosDoEndereco,
  type EnderecoDaConta,
} from '../../domain/endereco'
import { useConta } from '../composables/use-conta'
import { useEnvio } from '../composables/use-envio'

// T-1442 · REQ-14-12 (P14): um endereço, novo ou em edição.
const props = defineProps<{ endereco?: EnderecoDaConta }>()
const emit = defineEmits<{ salvo: [enderecos: readonly EnderecoDaConta[]]; cancelar: [] }>()

const { salvarEndereco } = useConta()
const { enviando, erros, falhaGeral, enviar } = useEnvio()
const inicial = props.endereco
const dados = reactive<DadosDoEndereco>({
  apelido: inicial?.apelido ?? '',
  destinatario: inicial?.destinatario ?? '',
  cep: inicial ? cepFormatado(inicial.cep) : '',
  logradouro: inicial?.logradouro ?? '',
  numero: inicial?.numero ?? '',
  complemento: inicial?.complemento ?? '',
  bairro: inicial?.bairro ?? '',
  cidade: inicial?.cidade ?? '',
  uf: inicial?.uf ?? '',
  principal: inicial?.principal ?? false,
})

async function aoEnviar(evento: Event): Promise<void> {
  const lista = await enviar(() => salvarEndereco({ ...dados }, props.endereco?.id), evento.target)
  if (lista) emit('salvo', lista)
}
</script>

<template>
  <form class="ts-form ts-form--caixa" novalidate @submit.prevent="aoEnviar">
    <h2>{{ endereco ? `Editar "${endereco.apelido}"` : 'Novo endereço' }}</h2>
    <p v-if="falhaGeral" class="ts-form__falha" role="alert">{{ falhaGeral }}</p>
    <div class="ts-form__linha">
      <Campo v-slot="controle" rotulo="Nome do endereço" :erro="erros.apelido">
        <input v-bind="controle" v-model="dados.apelido" type="text" placeholder="Casa" />
      </Campo>
      <Campo v-slot="controle" rotulo="Quem recebe" :erro="erros.destinatario">
        <input v-bind="controle" v-model="dados.destinatario" type="text" autocomplete="name" />
      </Campo>
    </div>
    <div class="ts-form__linha ts-form__linha--cep">
      <Campo v-slot="controle" rotulo="CEP" :erro="erros.cep">
        <input
          v-bind="controle"
          v-model="dados.cep"
          type="text"
          inputmode="numeric"
          maxlength="9"
          autocomplete="postal-code"
        />
      </Campo>
      <Campo v-slot="controle" rotulo="Rua ou avenida" :erro="erros.logradouro">
        <input
          v-bind="controle"
          v-model="dados.logradouro"
          type="text"
          autocomplete="address-line1"
        />
      </Campo>
    </div>
    <div class="ts-form__linha ts-form__linha--cep">
      <Campo v-slot="controle" rotulo="Número" :erro="erros.numero">
        <input v-bind="controle" v-model="dados.numero" type="text" />
      </Campo>
      <Campo v-slot="controle" rotulo="Complemento (opcional)">
        <input
          v-bind="controle"
          v-model="dados.complemento"
          type="text"
          autocomplete="address-line2"
        />
      </Campo>
    </div>
    <div class="ts-form__linha ts-form__linha--cidade">
      <Campo v-slot="controle" rotulo="Bairro" :erro="erros.bairro">
        <input v-bind="controle" v-model="dados.bairro" type="text" />
      </Campo>
      <Campo v-slot="controle" rotulo="Cidade" :erro="erros.cidade">
        <input v-bind="controle" v-model="dados.cidade" type="text" autocomplete="address-level2" />
      </Campo>
      <Campo v-slot="controle" rotulo="UF" :erro="erros.uf">
        <select v-bind="controle" v-model="dados.uf" autocomplete="address-level1">
          <option value="">UF</option>
          <option v-for="uf in UFS" :key="uf" :value="uf">{{ uf }}</option>
        </select>
      </Campo>
    </div>
    <label class="ts-form__marcar">
      <input v-model="dados.principal" type="checkbox" />
      Usar como endereço principal
    </label>
    <div class="ts-form__acoes">
      <Botao type="submit" variante="acao" :carregando="enviando">Salvar endereço</Botao>
      <Botao @click="emit('cancelar')">Cancelar</Botao>
    </div>
  </form>
</template>
