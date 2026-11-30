<script setup lang="ts">
import { computed } from 'vue'
import type { CriterioDeListagem } from '../../domain/criterio-de-listagem'
import { facetasExibiveis, type Faceta } from '../../domain/faceta'

// T-0314 · REQ-03-05, REQ-03-06, REQ-03-08: a lateral e o painel do celular (T-0317) usam este
// mesmo componente — `prefixo` evita ids duplicados quando os dois estão na página ao mesmo
// tempo. Classes `ts-filtros*` do protótipo (portal/alta-fidelidade/css/catalogo.css); a folha
// ainda não foi portada para o projeto — entra com a task que monta a página (T-0316), que a
// importa. `facetasExibiveis` (T-0305) decide o que mostrar; este componente só renderiza.
const props = defineProps<{
  facetas: readonly Faceta[]
  criterio: CriterioDeListagem
  prefixo?: string
}>()

const emit = defineEmits<{ alternar: [chave: string, valor: string]; limpar: [] }>()

const exibiveis = computed(() => facetasExibiveis(props.facetas, props.criterio))

function idDaOpcao(chave: string, valor: string): string {
  return `${props.prefixo ?? ''}faceta-${chave}-${valor.replace(/[^a-zA-Z0-9]+/g, '-')}`
}
</script>

<template>
  <div class="ts-filtros">
    <div class="ts-filtros__cabeca">
      <p class="ts-filtros__titulo">Filtrar</p>
      <button
        v-if="criterio.temFiltro()"
        type="button"
        class="ts-filtros__limpar"
        @click="emit('limpar')"
      >
        Limpar
      </button>
    </div>
    <fieldset v-for="faceta in exibiveis" :key="faceta.chave" class="ts-filtros__grupo">
      <legend>{{ faceta.rotulo }}</legend>
      <ul>
        <li v-for="opcao in faceta.opcoes" :key="opcao.valor">
          <label class="ts-filtros__opcao" :for="idDaOpcao(faceta.chave, opcao.valor)">
            <input
              :id="idDaOpcao(faceta.chave, opcao.valor)"
              type="checkbox"
              :value="opcao.valor"
              :checked="opcao.marcada"
              @change="emit('alternar', faceta.chave, opcao.valor)"
            />
            <span>{{ opcao.rotulo }}</span>
            <span class="ts-filtros__contagem ts-num">{{ opcao.total }}</span>
          </label>
        </li>
      </ul>
    </fieldset>
  </div>
</template>
