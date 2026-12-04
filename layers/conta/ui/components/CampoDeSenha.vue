<script setup lang="ts">
import { ref } from 'vue'

// T-1439 · REQ-14-09 (RNF-02): a senha com o botão de mostrar, dentro de um `Campo`.
defineOptions({ inheritAttrs: false })
const modelo = defineModel<string>({ required: true })
const visivel = ref(false)
</script>

<template>
  <div class="ts-senha">
    <input v-bind="$attrs" v-model="modelo" :type="visivel ? 'text' : 'password'" />
    <button
      type="button"
      class="ts-senha__ver"
      :aria-pressed="visivel"
      aria-label="Mostrar a senha"
      @click="visivel = !visivel"
    >
      {{ visivel ? 'Ocultar' : 'Mostrar' }}
    </button>
  </div>
</template>
