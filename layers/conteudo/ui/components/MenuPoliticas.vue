<script setup lang="ts">
import { formatarNumeroDeWhatsapp, linkDoWhatsapp, rotas, type ErroDoKernel } from '#layers/shared'
import type { ItemDoMenuDePoliticas } from '../../domain/menu-de-politicas'
import type { Contato } from '../../domain/navegacao'
import { iconeDaPolitica } from '../icone-da-politica'

// T-1010 · REQ-10-02, REQ-10-03 (spec 10, seções 5 e 6): o menu lateral das políticas, como o
// `politicas-nav.html.j2` do protótipo — a lista fixa (computador; 280 px e `sticky` vêm do
// `institucional.css`) e o acordeão "Todas as políticas" (celular, um `details` fechado), com os
// mesmos links. O item ativo é o único com `aria-current="page"` em cada lista. Não busca nada:
// recebe os itens de `menuDePoliticas` e o contato da navegação. Carregando: 8 linhas de
// esqueleto; erro: o `EstadoDeErro` no lugar das listas (o texto da política continua).
withDefaults(
  defineProps<{
    itens: readonly ItemDoMenuDePoliticas[]
    estado?: 'carregando' | 'sucesso' | 'erro'
    erro?: ErroDoKernel | null
    contato?: Contato | null
  }>(),
  { estado: 'sucesso', erro: null, contato: null },
)

const emit = defineEmits<{ tentar: [] }>()
</script>

<template>
  <aside class="ts-politicas-nav" aria-label="Políticas e ajuda">
    <div v-if="estado === 'carregando'" class="ts-politicas-nav__estado" aria-busy="true">
      <Esqueleto v-for="n in 8" :key="n" largura="100%" :altura="44" />
    </div>
    <div v-else-if="estado === 'erro' && erro" class="ts-politicas-nav__estado">
      <EstadoDeErro :erro="erro" @tentar="emit('tentar')" />
    </div>
    <template v-else-if="itens.length">
      <details class="ts-politicas-nav__movel">
        <summary>
          <Icone nome="menu" />Todas as políticas<Icone
            class="ts-politicas-nav__seta"
            nome="chevron-down"
          />
        </summary>
        <ul class="ts-politicas-nav__lista">
          <li v-for="item in itens" :key="item.slug">
            <NuxtLink
              :to="rotas.politica(item.slug)"
              :aria-current="item.ativo ? 'page' : undefined"
              ><Icone :nome="iconeDaPolitica(item.icone)" />{{ item.rotuloMenu }}</NuxtLink
            >
          </li>
        </ul>
      </details>
      <div class="ts-politicas-nav__fixo">
        <p class="ts-politicas-nav__titulo">Políticas e ajuda</p>
        <ul class="ts-politicas-nav__lista">
          <li v-for="item in itens" :key="item.slug">
            <NuxtLink
              :to="rotas.politica(item.slug)"
              :aria-current="item.ativo ? 'page' : undefined"
              ><Icone :nome="iconeDaPolitica(item.icone)" />{{ item.rotuloMenu }}</NuxtLink
            >
          </li>
        </ul>
        <div v-if="contato" class="ts-politicas-nav__rodape">
          <p>Ficou alguma dúvida? Atendimento: {{ contato.atendimento }}.</p>
          <a class="ts-btn ts-btn--whatsapp ts-btn--block" :href="linkDoWhatsapp(contato.whatsapp)"
            ><Icone nome="whatsapp" />{{ formatarNumeroDeWhatsapp(contato.whatsapp) }}</a
          >
        </div>
      </div>
    </template>
  </aside>
</template>
