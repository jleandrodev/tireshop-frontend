<script setup lang="ts">
import { rotas } from '#layers/shared'
import { iniciais, primeiroNome } from '../../domain/cliente'
import { useSessao } from '../composables/use-sessao'

// T-1439 · REQ-14-09 (P11): a moldura da área logada — quem está na conta, o menu dela e "Sair".
// No computador o menu fica ao lado; no celular, em linha, rolando na horizontal.
defineProps<{ titulo: string; descricao?: string }>()
const emit = defineEmits<{ saiu: [] }>()

const { cliente, sair } = useSessao()

const ITENS = [
  { rotulo: 'Visão geral', icone: 'user', href: rotas.minhaConta() },
  { rotulo: 'Meus pedidos', icone: 'package', href: rotas.meusPedidos() },
  { rotulo: 'Meus dados', icone: 'file-text', href: rotas.meusDados() },
  { rotulo: 'Endereços', icone: 'map-pin', href: rotas.meusEnderecos() },
] as const

const saindo = ref(false)
const falhaAoSair = ref(false)

async function aoSair(): Promise<void> {
  saindo.value = true
  falhaAoSair.value = false
  const resultado = await sair()
  saindo.value = false
  if (resultado.ok) emit('saiu')
  else falhaAoSair.value = true
}
</script>

<template>
  <div class="ts-conta">
    <aside class="ts-conta__lado">
      <div class="ts-conta__quem ts-on-ink">
        <span class="ts-conta__iniciais" aria-hidden="true">{{
          iniciais(cliente?.nome ?? '')
        }}</span>
        <p>
          <strong>Olá, {{ primeiroNome(cliente?.nome ?? '') }}</strong>
          <span>{{ cliente?.email }}</span>
        </p>
      </div>
      <nav aria-label="Minha conta">
        <ul class="ts-conta__menu">
          <li v-for="item in ITENS" :key="item.href">
            <NuxtLink :to="item.href" exact-active-class="ts-conta__atual">
              <Icone :nome="item.icone" />{{ item.rotulo }}
            </NuxtLink>
          </li>
          <li>
            <button type="button" :disabled="saindo" @click="aoSair">
              <Icone nome="lock" />Sair
            </button>
          </li>
        </ul>
      </nav>
      <p v-if="falhaAoSair" class="ts-form__falha" role="alert">
        Não deu para sair agora. Tente de novo.
      </p>
    </aside>
    <div class="ts-conta__corpo">
      <header class="ts-conta__cabeca">
        <p class="ts-conta__sobre">Minha conta</p>
        <h1>{{ titulo }}</h1>
        <p v-if="descricao" class="ts-conta__descricao">{{ descricao }}</p>
      </header>
      <slot />
    </div>
  </div>
</template>
