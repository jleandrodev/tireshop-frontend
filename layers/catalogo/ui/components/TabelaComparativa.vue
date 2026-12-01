<script setup lang="ts">
import { computed, ref } from 'vue'
import { rotas } from '#layers/shared'
import type { ChaveDaLinha, LinhaDaComparacao } from '../../domain/linhas-da-comparacao'
import type { Produto } from '../../domain/produto'

// T-0812 · REQ-08-06, REQ-08-07, REQ-08-08, REQ-08-09, REQ-08-11, REQ-08-12: o passo "2. Compare" —
// uma coluna por pneu, a primeira coluna (rótulos) fixa, dentro de um bloco que rola para o lado
// no celular. Não calcula nada: linhas, melhores e iguais chegam prontos (`useComparacao`, T-0810).
// "Só as diferenças" é estado do próprio componente; a etiqueta do INMETRO e as ações nunca somem.
// O realce não depende só de cor: a célula leva "melhor valor" para leitor de tela, e há a
// legenda. Comprar (verde, uma unidade) só emite o código: quem adiciona ao carrinho é a página.
const props = defineProps<{
  produtos: readonly Produto[]
  linhas: readonly LinhaDaComparacao[]
  melhores: ReadonlyMap<ChaveDaLinha, ReadonlySet<string>>
  iguais: ReadonlySet<ChaveDaLinha>
  atualizando?: boolean
}>()

const emit = defineEmits<{
  remover: [id: string]
  comprar: [id: string]
}>()

const soDiferencas = ref(false)

const linhasVisiveis = computed(() =>
  soDiferencas.value
    ? props.linhas.filter((linha) => !props.iguais.has(linha.chave))
    : props.linhas,
)

function eMelhor(chave: ChaveDaLinha, produtoId: string): boolean {
  return props.melhores.get(chave)?.has(produtoId) ?? false
}
</script>

<template>
  <div class="ts-comparar__tabela">
    <div class="ts-comparar__ferramentas">
      <h2 id="t-tabela">2. Compare</h2>
      <label class="ts-comparar__dif">
        <input v-model="soDiferencas" type="checkbox" />
        Só as diferenças
      </label>
      <span class="ts-comparar__legenda">
        <i class="ts-comp__amostra" aria-hidden="true" />
        Melhor valor da linha
      </span>
    </div>
    <div
      class="ts-comparar__rolagem"
      role="region"
      aria-labelledby="t-tabela"
      tabindex="0"
      :aria-busy="atualizando ? 'true' : undefined"
    >
      <table class="ts-comp">
        <caption class="ts-sr-only">
          Comparação de pneus lado a lado
        </caption>
        <thead>
          <tr>
            <th scope="col" class="ts-comp__rot">Pneu</th>
            <th
              v-for="produto in produtos"
              :key="produto.id"
              scope="col"
              class="ts-comp__col"
              :data-id="produto.id"
            >
              <img
                :src="produto.imagem.src"
                :width="produto.imagem.largura"
                :height="produto.imagem.altura"
                loading="lazy"
                alt=""
              />
              <span class="ts-comp__marca">{{ produto.marca.nome }}</span>
              <a class="ts-comp__nome" :href="rotas.produto(produto)">{{ produto.nome }}</a>
              <button
                class="ts-link ts-comp__remover"
                type="button"
                :aria-label="`Remover ${produto.nome} da comparação`"
                @click="emit('remover', produto.id)"
              >
                Remover
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="linha in linhasVisiveis" :key="linha.chave" :data-linha="linha.chave">
            <th scope="row" class="ts-comp__rot">{{ linha.rotulo }}</th>
            <td
              v-for="celula in linha.celulas"
              :key="celula.produtoId"
              :data-id="celula.produtoId"
              :class="{ 'ts-comp__melhor': eMelhor(linha.chave, celula.produtoId) }"
            >
              <strong
                v-if="linha.chave === 'precoAVista' && celula.valor !== undefined"
                class="ts-num"
                >{{ celula.texto }}</strong
              >
              <template v-else>{{ celula.texto }}</template>
              <span v-if="celula.detalhe">{{ celula.detalhe }}</span>
              <span v-if="eMelhor(linha.chave, celula.produtoId)" class="ts-sr-only">
                melhor valor</span
              >
            </td>
          </tr>
          <tr data-linha="inmetro">
            <th scope="row" class="ts-comp__rot">Etiqueta do INMETRO</th>
            <td v-for="produto in produtos" :key="produto.id" :data-id="produto.id">
              <a v-if="produto.inmetro" :href="rotas.produto(produto) + '#inmetro'">
                <img
                  class="ts-comp__etiqueta"
                  :src="produto.inmetro.src"
                  :width="produto.inmetro.largura"
                  :height="produto.inmetro.altura"
                  loading="lazy"
                  :alt="`Etiqueta do INMETRO do ${produto.nome}`"
                />
              </a>
              <template v-else>—</template>
            </td>
          </tr>
          <tr class="ts-comp__acoes" data-linha="acoes">
            <th scope="row" class="ts-comp__rot"><span class="ts-sr-only">Ações</span></th>
            <td v-for="produto in produtos" :key="produto.id" :data-id="produto.id">
              <a class="ts-btn ts-btn--outline ts-btn--block" :href="rotas.produto(produto)"
                >Ver produto</a
              >
              <button
                v-if="produto.podeComprar()"
                class="ts-btn ts-btn--acao ts-btn--block"
                type="button"
                :aria-label="`Comprar ${produto.nome}`"
                @click="emit('comprar', produto.id)"
              >
                Comprar
              </button>
              <a
                v-else
                class="ts-btn ts-btn--outline ts-btn--block"
                :href="rotas.produto(produto)"
                :aria-label="`Avise-me quando chegar: ${produto.nome}`"
                >Avise-me</a
              >
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
