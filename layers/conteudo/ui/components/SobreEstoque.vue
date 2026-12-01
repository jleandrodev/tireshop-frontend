<script setup lang="ts">
import { useId } from 'vue'
import type { BlocoDeTexto } from '../../domain/bloco-de-texto'
import type { Imagem } from '#layers/shared'

// T-1108 · REQ-11-07: a seção Estoque — dois textos lado a lado (as colunas de
// `estoqueEmColunas()`: o título "Estoque" em H2 abre a primeira; a segunda começa no H3) e as 3
// fotos embaixo. Sem fotos, a lista some.
defineProps<{
  titulo: string
  colunas: readonly (readonly BlocoDeTexto[])[]
  fotos: readonly Imagem[]
}>()

const id = useId()
</script>

<template>
  <section id="estoque" class="ts-secao ts-secao--cinza" :aria-labelledby="`${id}-titulo`">
    <div class="ts-container">
      <div class="ts-sobre-dupla">
        <SobreTexto
          v-for="(blocos, indice) in colunas"
          :key="indice"
          :titulo="indice === 0 ? titulo : undefined"
          :id-do-titulo="indice === 0 ? `${id}-titulo` : undefined"
          :blocos="blocos"
        />
      </div>
      <ul v-if="fotos.length" class="ts-sobre-fotos" aria-label="Fotos do estoque">
        <li v-for="foto in fotos" :key="foto.src">
          <img
            :src="foto.src"
            :width="foto.largura"
            :height="foto.altura"
            :alt="foto.alt"
            loading="lazy"
          />
        </li>
      </ul>
    </div>
  </section>
</template>
