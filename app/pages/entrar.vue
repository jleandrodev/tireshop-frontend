<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/formularios.css'
import '~/assets/css/conta.css'
import { caminhoDeVolta, rotas } from '~~/layers/shared'

// T-1439 · REQ-14-09 (P10): entrar ou criar conta, em abas (`?aba=cadastro`). Depois de entrar,
// volta para onde a pessoa queria ir (`?voltar`, só caminho deste site).
definePageMeta({ middleware: 'visitante' })
useCabecaPrivada('Entrar ou criar conta', rotas.entrar())

const route = useRoute()
const router = useRouter()
const cadastro = computed(() => route.query.aba === 'cadastro')

function escolher(aba: 'entrar' | 'cadastro'): void {
  void router.replace({ query: { ...route.query, aba: aba === 'cadastro' ? aba : undefined } })
}

function aoEntrar(): Promise<unknown> {
  return router.push(caminhoDeVolta(route.query.voltar))
}
</script>

<template>
  <div class="ts-container ts-pagina">
    <Migalhas :migalhas="[{ rotulo: 'Entrar', href: null }]" />
    <section class="ts-acesso__cartao ts-acesso__cartao--sozinho" aria-label="Acesso à conta">
      <div class="ts-alternador" role="group" aria-label="Entrar ou criar conta">
        <button type="button" :aria-pressed="!cadastro" @click="escolher('entrar')">
          Já tenho conta
        </button>
        <button type="button" :aria-pressed="cadastro" @click="escolher('cadastro')">
          Criar conta
        </button>
      </div>
      <h1>{{ cadastro ? 'Criar conta' : 'Entrar' }}</h1>
      <FormularioCadastro v-if="cadastro" @entrou="aoEntrar" />
      <FormularioEntrar v-else @entrou="aoEntrar" />
    </section>
  </div>
</template>
