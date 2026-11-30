<script setup lang="ts">
import { useId } from 'vue'

// T-0206/T-0511 · REQ-02-04 (RF-09), REQ-05-11: só emite o texto digitado — interpretar a medida
// e navegar é do módulo 05 (`useBuscaPneu().buscarPorTexto`, chamado pelo layout padrão). Campo
// vazio não emite. `mensagemDeErro` chega por prop porque quem decide se o texto é válido é quem
// chama, não este componente.
defineProps<{ mensagemDeErro?: string }>()

const emit = defineEmits<{ buscar: [texto: string] }>()

const texto = ref('')
const idDaMensagem = useId()

function enviar(): void {
  const valor = texto.value.trim()
  if (!valor) return
  emit('buscar', valor)
}
</script>

<template>
  <form class="ts-busca" role="search" @submit.prevent="enviar">
    <label class="ts-busca__rotulo" for="busca-por-medida">Busca por Medida</label>
    <div class="ts-busca__campo">
      <input
        id="busca-por-medida"
        v-model="texto"
        type="search"
        placeholder="Encontre o pneu ex: 225/45R17"
        :aria-invalid="mensagemDeErro ? true : undefined"
        :aria-describedby="mensagemDeErro ? idDaMensagem : undefined"
      />
      <button type="submit" aria-label="Buscar">
        <Icone nome="search" />
      </button>
    </div>
    <p v-if="mensagemDeErro" :id="idDaMensagem" class="ts-busca__erro">
      {{ mensagemDeErro }}
    </p>
  </form>
</template>
