<script setup lang="ts">
import { useId } from 'vue'
import { rotas } from '#layers/shared'
import type { ProdutoResumo } from '../../domain/produto-resumo'

// T-0427 · REQ-04-17: até 4 cards de pneus relacionados, numa chamada própria (a página não
// espera por ela). Enquanto carrega, 4 esqueletos do tamanho do card; vazio ou falha, a página
// nem monta a seção. "Veja também" vira "Alternativas disponíveis" no produto sem estoque.
defineProps<{
  titulo: string
  aro: string
  departamento: { slug: string; nome: string }
  produtos: readonly ProdutoResumo[]
  carregando: boolean
}>()

const emit = defineEmits<{ comprar: [id: string] }>()

const id = useId()
</script>

<template>
  <section id="alternativas" class="ts-secao ts-secao--cinza" :aria-labelledby="`${id}-titulo`">
    <div class="ts-container">
      <div class="ts-secao__cabeca">
        <div>
          <h2 :id="`${id}-titulo`" class="ts-secao__titulo">{{ titulo }}</h2>
          <p class="ts-secao__intro">Outros pneus aro {{ aro }} para o mesmo tipo de veículo.</p>
        </div>
        <a class="ts-link" :href="rotas.categoria(departamento.slug)"
          >Ver todos os {{ departamento.nome.toLocaleLowerCase('pt-BR') }}</a
        >
      </div>
      <div class="ts-grade-produtos ts-grade-produtos--4" :aria-busy="carregando">
        <template v-if="carregando">
          <Esqueleto v-for="n in 4" :key="n" largura="100%" :altura="420" />
        </template>
        <template v-else>
          <CardProduto
            v-for="produto in produtos"
            :key="produto.id"
            :produto="produto"
            @comprar="emit('comprar', $event)"
          />
        </template>
      </div>
    </div>
  </section>
</template>
