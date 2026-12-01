<script lang="ts">
import type { Imagem } from '#layers/shared'

// T-1107 · REQ-11-05: o cartão de loja do Sobre nós (`ts-sobre-loja`). Conteúdo não importa o
// contexto Lojas (docs/domain/context-map.md): o cartão declara o próprio formato, e quem converte
// `LojaResumo` para ele é a página (T-1215, módulo 12). Mostra os 6 primeiros serviços; o resto
// fica num `details` (funciona sem JavaScript e com teclado).
export type LojaDoSobre = {
  readonly slug: string
  readonly nome: string
  readonly telefone: string
  readonly endereco: { readonly logradouro: string; readonly cidade: string; readonly uf: string }
  readonly horario: readonly string[]
  readonly servicos: readonly string[]
  readonly foto: Imagem
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { linkDeTelefone, rotas } from '#layers/shared'

const SERVICOS_VISIVEIS = 6

const props = defineProps<{ loja: LojaDoSobre }>()

const primeiros = computed(() => props.loja.servicos.slice(0, SERVICOS_VISIVEIS))
const demais = computed(() => props.loja.servicos.slice(SERVICOS_VISIVEIS))
</script>

<template>
  <article class="ts-sobre-loja">
    <img
      :src="loja.foto.src"
      :width="loja.foto.largura"
      :height="loja.foto.altura"
      :alt="loja.foto.alt"
      loading="lazy"
    />
    <div class="ts-sobre-loja__corpo">
      <h3>{{ loja.nome }}</h3>
      <a class="ts-sobre-loja__fone ts-num" :href="linkDeTelefone(loja.telefone)">{{
        loja.telefone
      }}</a>
      <address>
        {{ loja.endereco.logradouro }}<br />{{ loja.endereco.cidade }}/{{ loja.endereco.uf }}
      </address>
      <p class="ts-sobre-loja__horario">
        <template v-for="(linha, indice) in loja.horario" :key="indice"
          ><br v-if="indice > 0" />{{ linha }}</template
        >
      </p>
      <ul class="ts-sobre-servicos" aria-label="Serviços">
        <li v-for="servico in primeiros" :key="servico">{{ servico }}</li>
      </ul>
      <details v-if="demais.length" class="ts-sobre-mais">
        <summary>Ver todos os {{ loja.servicos.length }} serviços</summary>
        <ul class="ts-sobre-servicos">
          <li v-for="servico in demais" :key="servico">{{ servico }}</li>
        </ul>
      </details>
      <a class="ts-btn ts-btn--brand" :href="rotas.loja(loja.slug)"
        ><Icone nome="store" />Conheça a loja</a
      >
    </div>
  </article>
</template>
