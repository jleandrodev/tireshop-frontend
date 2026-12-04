<script setup lang="ts">
import { onMounted } from 'vue'
import { useConsentimento } from '../medicao/use-consentimento'
import { rotas } from '../routing/rotas'

// T-0212 · REQ-02-14 e T-1707 · REQ-17-01: a pergunta sobre medição e anúncios, com recusa tão à
// mão quanto o aceite. `<ClientOnly>` garante que não sai no HTML do servidor (precisa do
// `localStorage`). Na página de loja não existe verde (ADR 0009): `semAcao`.
defineProps<{ semAcao?: boolean }>()

const { perguntando, ler, decidir } = useConsentimento()
onMounted(ler)
</script>

<template>
  <ClientOnly>
    <div v-if="perguntando" class="ts-cookies" role="region" aria-label="Aviso de cookies">
      <p>
        Usamos cookies para o site funcionar. Com o seu aceite, também medimos o uso e anunciamos.
        <NuxtLink class="ts-link" :to="rotas.politica('privacidade')">
          Política de privacidade
        </NuxtLink>
      </p>
      <div class="ts-cookies__botoes">
        <Botao @click="decidir('recusado')">Recusar</Botao>
        <Botao :variante="semAcao ? 'contorno' : 'acao'" @click="decidir('aceito')">Aceitar</Botao>
      </div>
    </div>
  </ClientOnly>
</template>
