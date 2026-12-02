<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import type { Produto } from '../../domain/produto'

// T-0424 · REQ-04-15: a seção "Veículos compatíveis". Com mais de 8, a busca por modelo
// (`mostraBuscaDeVeiculos()` e `veiculosCom()` do `Produto` — a regra não mora aqui). A tabela
// rola dentro do próprio bloco (`.ts-veiculos`), não a página, no celular.
const props = defineProps<{ produto: Produto }>()

const id = useId()
const termo = ref('')
const veiculos = computed(() => props.produto.veiculosCom(termo.value))
</script>

<template>
  <section id="veiculos" class="ts-produto__secao" :aria-labelledby="`${id}-titulo`">
    <div class="ts-produto__secao-cabeca">
      <h2 :id="`${id}-titulo`">Veículos compatíveis</h2>
      <label v-if="produto.mostraBuscaDeVeiculos()" class="ts-veiculos__busca">
        <span class="ts-sr-only">Buscar modelo</span>
        <Icone nome="search" />
        <input v-model="termo" type="search" placeholder="Buscar modelo" />
      </label>
    </div>
    <template v-if="produto.veiculos.length > 0">
      <div
        v-if="veiculos.length > 0"
        class="ts-veiculos"
        role="region"
        aria-label="Lista de veículos compatíveis"
        tabindex="0"
      >
        <table class="ts-tabela ts-tabela--veiculos">
          <thead>
            <tr>
              <th scope="col">Fabricante</th>
              <th scope="col">Modelo</th>
              <th scope="col">Versão</th>
              <th scope="col">Ano</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="veiculo in veiculos"
              :key="`${veiculo.fabricante}|${veiculo.modelo}|${veiculo.versao}|${veiculo.ano}`"
            >
              <td>{{ veiculo.fabricante }}</td>
              <td>{{ veiculo.modelo }}</td>
              <td>{{ veiculo.versao }}</td>
              <td class="ts-num">{{ veiculo.ano }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="ts-veiculos__nota" role="status">Nenhum veículo com esse modelo</p>
      <p class="ts-veiculos__nota">
        Lista de referência. Confira sempre a medida gravada no pneu atual ou no manual do veículo.
      </p>
    </template>
    <p v-else class="ts-veiculos__nota">
      Confira a medida gravada na lateral do pneu atual ou no manual do veículo.
    </p>
  </section>
</template>
