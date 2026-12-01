<script setup lang="ts">
import type { Loja } from '../../domain/loja'

// T-1222 · REQ-12-18: as condições da loja em 3 cartões (`ts-vantagens ts-vantagens--3`), com o
// que a API mandar em `condicoes`. A chave de ícone vira um ícone do sprite; chave desconhecida
// usa o ícone padrão. Sem condições, a seção some.
const ICONES: Record<string, string> = {
  cartao: 'credit-card',
  desconto: 'badge-percent',
  instalacao: 'wrench',
}
const ICONE_PADRAO = 'shield-check'

defineProps<{ loja: Loja }>()

function icone(chave: string): string {
  return ICONES[chave] ?? ICONE_PADRAO
}
</script>

<template>
  <section
    v-if="loja.condicoes.length"
    class="ts-secao ts-secao--beneficios"
    aria-label="Condições da loja"
  >
    <div class="ts-container">
      <ul class="ts-vantagens ts-vantagens--3">
        <li v-for="condicao in loja.condicoes" :key="condicao.titulo">
          <Icone :nome="icone(condicao.icone)" />
          <strong>{{ condicao.titulo }}</strong>
          <span>{{ condicao.texto }}</span>
        </li>
      </ul>
    </div>
  </section>
</template>
