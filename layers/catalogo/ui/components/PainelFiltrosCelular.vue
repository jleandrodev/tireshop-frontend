<script setup lang="ts">
import { nextTick, useTemplateRef, watch } from 'vue'
import type { CriterioDeListagem, Ordenacao } from '../../domain/criterio-de-listagem'
import type { Faceta } from '../../domain/faceta'
import type { OpcaoDeOrdenacao } from '../../domain/portas'

// T-0317 · REQ-03-11: o painel do celular reaproveita `Dialogo` (T-0112, mesma base do
// `MenuCelular`, T-0209: foco preso e Esc são do `<dialog>` nativo; `fecharAcimaDe` fecha ao
// passar de 900px) e `FacetasListagem` (T-0314, com `prefixo` — a lateral do computador some no
// celular, mas nunca chega a coexistir na mesma página com este painel ao mesmo tempo; o
// `prefixo` evita qualquer id duplicado mesmo assim). "Ver N pneus" só fecha o painel: marcar
// uma faceta já filtra ao vivo (o mesmo `@alternar` da lateral), igual à T-0315.
//
// Foco na ordenação: um `watch` chamando `.focus()` depois do `Dialogo` abrir (T-0112). Achado
// testando contra o Chromium de verdade (não é problema de corrida): a regra de `.ts-ordenacao {
// display: none }` para telas <= 899px (pensada pra lateral do computador) também escondia este
// `<select>` dentro do próprio painel do celular — um elemento de 0×0 nunca aceita foco. Corrigido
// em `catalogo.css` (`.ts-filtros-painel__corpo .ts-ordenacao { display: flex }`), não aqui.
const props = defineProps<{
  aberto: boolean
  facetas: readonly Faceta[]
  criterio: CriterioDeListagem
  ordenacoes: readonly OpcaoDeOrdenacao[]
  total: number
  foco?: 'ordenacao'
}>()

const emit = defineEmits<{
  fechar: []
  alternar: [chave: string, valor: string]
  ordenar: [ordem: Ordenacao]
  limpar: []
}>()

const selectOrdenacao = useTemplateRef<HTMLSelectElement>('selectOrdenacao')

watch(
  () => props.aberto,
  async (aberto) => {
    if (!aberto || props.foco !== 'ordenacao') return
    await nextTick()
    selectOrdenacao.value?.focus()
  },
)
</script>

<template>
  <Dialogo
    :aberto="aberto"
    class="ts-filtros-painel"
    titulo="Filtrar e ordenar"
    rotulo-fechar="Fechar filtros"
    variante="direita"
    :fechar-acima-de="900"
    @fechar="emit('fechar')"
  >
    <div class="ts-filtros-painel__corpo">
      <div class="ts-ordenacao ts-ordenacao--painel">
        <Campo rotulo="Ordenar por">
          <template #default="slotProps">
            <select
              ref="selectOrdenacao"
              v-bind="slotProps"
              :value="criterio.ordem"
              @change="emit('ordenar', ($event.target as HTMLSelectElement).value as Ordenacao)"
            >
              <option v-for="opcao in ordenacoes" :key="opcao.valor" :value="opcao.valor">
                {{ opcao.rotulo }}
              </option>
            </select>
          </template>
        </Campo>
      </div>
      <FacetasListagem
        :facetas="facetas"
        :criterio="criterio"
        prefixo="painel-"
        @alternar="(chave, valor) => emit('alternar', chave, valor)"
        @limpar="emit('limpar')"
      />
    </div>
    <div class="ts-filtros-painel__rodape">
      <Botao type="button" variante="acao" class="ts-btn--block" @click="emit('fechar')"
        >Ver {{ total }} pneus</Botao
      >
    </div>
  </Dialogo>
</template>
