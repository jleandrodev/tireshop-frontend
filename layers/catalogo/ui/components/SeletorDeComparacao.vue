<script setup lang="ts">
import type { ErroDoKernel } from '#layers/shared'
import type { OpcoesDoSeletor } from '../../application/listar-candidatos'
import { MAXIMO_DA_COMPARACAO } from '../../domain/comparacao'
import type { FiltroDoSeletor } from '../../domain/criterio-de-listagem'
import { mostraPreco, type ProdutoResumo } from '../../domain/produto-resumo'
import type { Escolhido, EstadoDaLista } from '../composables/use-comparacao'

// T-0811 · REQ-08-03, REQ-08-04, REQ-08-05: o passo "1. Escolha os pneus" do Comparar — cinco
// filtros (largura, altura e aro separados; marca; preço à vista — cliente, 01/12/2026), a lista marcável e as etiquetas dos escolhidos. Sem
// busca própria: recebe tudo pronto (`useComparacao`, T-0810) e só emite intenções. Classes
// `ts-seletor*` do protótipo (comparar.css); cada item é um `label` de pelo menos 44 px com a caixa
// de marcar cobrindo o cartão inteiro.
const props = defineProps<{
  filtro: FiltroDoSeletor
  opcoes: OpcoesDoSeletor
  candidatos: readonly ProdutoResumo[]
  estado: EstadoDaLista
  erro: ErroDoKernel | null
  escolhidos: readonly Escolhido[]
  cheia: boolean
}>()

const emit = defineEmits<{
  filtrar: [filtro: FiltroDoSeletor]
  alternar: [id: string]
  remover: [id: string]
  limpar: []
  tentar: []
}>()

type ChaveDoFiltro = keyof FiltroDoSeletor

const FILTROS: readonly { chave: ChaveDoFiltro; rotulo: string; todos: string }[] = [
  { chave: 'largura', rotulo: 'Largura', todos: 'Todas as larguras' },
  { chave: 'altura', rotulo: 'Altura', todos: 'Todas as alturas' },
  { chave: 'aro', rotulo: 'Aro', todos: 'Todos os aros' },
  { chave: 'marca', rotulo: 'Marca', todos: 'Todas as marcas' },
  { chave: 'preco', rotulo: 'Preço à vista', todos: 'Qualquer preço' },
]

const QUANTOS_ESQUELETOS = 6

function mudarFiltro(chave: ChaveDoFiltro, evento: Event): void {
  const valor = (evento.target as HTMLSelectElement).value
  emit('filtrar', { ...props.filtro, [chave]: valor })
}

function escolhido(id: string): boolean {
  return props.escolhidos.some((item) => item.id === id)
}

function nomeSemPneu(nome: string): string {
  return nome.replace(/^Pneu\s+/, '')
}

function marcaEMedida(item: ProdutoResumo): string {
  return [item.marca?.nome, item.medida?.rotulo].filter(Boolean).join(' · ')
}

function precoENota(item: ProdutoResumo): string {
  const partes: string[] = []
  partes.push(
    mostraPreco(item) && item.preco
      ? `${item.preco.aVista.valor.formatar()} à vista`
      : 'Sem estoque',
  )
  if (item.nota !== undefined) {
    const nota = item.nota.toLocaleString('pt-BR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })
    partes.push(`nota ${nota}`)
  }
  return partes.join(' · ')
}
</script>

<template>
  <section class="ts-seletor" aria-labelledby="t-seletor">
    <div class="ts-seletor__topo">
      <h2 id="t-seletor">1. Escolha os pneus</h2>
      <p class="ts-seletor__contagem">
        <span role="status"
          ><strong>{{ escolhidos.length }}</strong> de {{ MAXIMO_DA_COMPARACAO }} escolhidos</span
        >
        <button class="ts-link ts-comparar__limpar" type="button" @click="emit('limpar')">
          Limpar a escolha
        </button>
      </p>
    </div>
    <ul class="ts-seletor__escolhidos" aria-label="Pneus escolhidos">
      <li v-for="item in escolhidos" :key="item.id" class="ts-seletor__chip">
        {{ item.nome }}
        <button
          type="button"
          :aria-label="`Remover ${item.nome} da comparação`"
          @click="emit('remover', item.id)"
        >
          ×
        </button>
      </li>
    </ul>
    <div class="ts-seletor__filtros" role="group" aria-label="Filtrar a lista de pneus">
      <div v-for="filtroDef in FILTROS" :key="filtroDef.chave" class="ts-campo ts-campo--texto">
        <label :for="`comp-f-${filtroDef.chave}`">{{ filtroDef.rotulo }}</label>
        <div class="ts-campo__caixa">
          <select
            :id="`comp-f-${filtroDef.chave}`"
            :value="filtro[filtroDef.chave] ?? ''"
            @change="mudarFiltro(filtroDef.chave, $event)"
          >
            <option value="">{{ filtroDef.todos }}</option>
            <option
              v-for="opcao in opcoes[filtroDef.chave]"
              :key="opcao.valor"
              :value="opcao.valor"
              :selected="opcao.valor === filtro[filtroDef.chave]"
            >
              {{ opcao.rotulo }}
            </option>
          </select>
        </div>
      </div>
    </div>

    <EstadoDeErro v-if="estado === 'erro' && erro" :erro="erro" @tentar="emit('tentar')" />
    <ul v-else-if="estado === 'carregando'" class="ts-seletor__lista" aria-busy="true">
      <li v-for="indice in QUANTOS_ESQUELETOS" :key="indice" class="ts-seletor__item">
        <Esqueleto largura="100%" :altura="88" />
      </li>
    </ul>
    <p v-else-if="estado === 'vazio'" class="ts-seletor__nenhum">
      Nenhum pneu com esses filtros. Mude a largura, a altura, o aro, a marca ou o preço.
    </p>
    <ul v-else class="ts-seletor__lista">
      <li
        v-for="item in candidatos"
        :key="item.id"
        class="ts-seletor__item"
        :class="{
          'is-on': escolhido(item.id),
          'is-off': cheia && !escolhido(item.id),
        }"
      >
        <label>
          <input
            type="checkbox"
            :checked="escolhido(item.id)"
            :disabled="cheia && !escolhido(item.id)"
            @change="emit('alternar', item.id)"
          />
          <img :src="item.imagem.src" width="64" height="57" loading="lazy" alt="" />
          <span class="ts-seletor__txt">
            <span class="ts-seletor__marca">{{ marcaEMedida(item) }}</span>
            <span class="ts-seletor__nome">{{ nomeSemPneu(item.nome) }}</span>
            <span class="ts-seletor__preco ts-num">{{ precoENota(item) }}</span>
          </span>
          <span class="ts-seletor__marcar" aria-hidden="true" />
        </label>
      </li>
    </ul>
  </section>
</template>
