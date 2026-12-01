<script setup lang="ts">
import { HtmlSeguro } from '#layers/shared'
import type { ResumoDaComparacao } from '../../domain/resumo-da-comparacao'

// T-0813 · REQ-08-13: o acordeão "Para decidir", abaixo da tabela e centralizado (comparar.css).
// "Qual escolher?" lista os três destaques do resumo (T-0804), marcado como ilustrativo — a regra
// editorial é do cliente (D5). "Como ler esta tabela" é texto fixo do componente, o do protótipo.
// Usa o `Acordeao` de shared/ui pelo encaixe `resposta` (os nomes vêm da API: texto, não HTML).
// Com o resumo vazio (menos de 2 pneus), não aparece.
defineProps<{ resumo: ResumoDaComparacao }>()

const SEM_HTML = (() => {
  const resultado = HtmlSeguro.criar('')
  if (!resultado.ok) throw new Error('ResumoComparacao: HtmlSeguro vazio recusado')
  return resultado.valor
})()

const ITENS = [
  { id: 'qual', pergunta: 'Qual escolher?', resposta: SEM_HTML },
  { id: 'como-ler', pergunta: 'Como ler esta tabela', resposta: SEM_HTML },
] as const
</script>

<template>
  <section v-if="resumo.destaques.length > 0" class="ts-comparar__ajuda" aria-labelledby="t-resumo">
    <h2 id="t-resumo">Para decidir</h2>
    <Acordeao :itens="ITENS" prefixo-id="comp" nivel-titulo="h3">
      <template #resposta="{ item }">
        <template v-if="item.id === 'qual'">
          <ul class="ts-comparar__resumo-lista">
            <li v-for="destaque in resumo.destaques" :key="destaque.tipo">
              <strong>{{ destaque.rotulo }}</strong> {{ destaque.nome }} ({{ destaque.valor }})
            </li>
          </ul>
          <p v-if="resumo.ilustrativo" class="ts-comparar__nota">
            Resumo ilustrativo, calculado só sobre os pneus escolhidos.
          </p>
        </template>
        <template v-else>
          <p>
            A célula realçada é o melhor valor da linha: menor preço e maiores índices de carga e
            velocidade, treadwear e nota.
          </p>
          <p>
            Treadwear é o índice de durabilidade da banda: quanto maior, mais ela dura. Tração (de
            AA a C) e temperatura (de A a C) vêm do teste UTQG.
          </p>
          <p>
            O seu carro pede, no mínimo, os índices de carga e velocidade do manual. A etiqueta do
            INMETRO traz a eficiência energética, a aderência em piso molhado e o ruído externo.
          </p>
        </template>
      </template>
    </Acordeao>
  </section>
</template>
