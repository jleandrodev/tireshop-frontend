<script setup lang="ts">
import { computed, ref } from 'vue'
import '~/assets/css/institucional.css'
import {
  abertura,
  estoqueEmColunas,
  linhas,
  MIGALHAS_DO_SOBRE_NOS,
  metadadosDoInstitucional,
  useConteudo,
  type ErroDeConteudo,
  type Institucional,
  type LojaDoSobre,
} from '~~/layers/conteudo'
import { useBuscaPneu } from '~~/layers/catalogo'
import { useResumoDaLoja } from '~~/layers/avaliacoes'

// T-1108 · REQ-11-01, REQ-11-02, REQ-11-03, REQ-11-06, REQ-11-07, REQ-11-09, REQ-11-11,
// REQ-11-12: o Sobre nós, em formato de landing page. Compõe Conteúdo (hero, fatos, linhas,
// lojas, estoque, metadados), Catálogo (o filtro compacto do topo) e Avaliações (a faixa antes do
// rodapé). O conteúdo vem de `GET /institucional`, no servidor (SEO); falha vira o estado de erro
// com "Tentar de novo", e a página responde 200. As lojas chegam por uma lista que nasce vazia: a
// ligação com `GET /lojas` (contexto Lojas, convertido aqui para `LojaDoSobre`) é a T-1215.
const { opcoes, estado: estadoDaBusca, buscar } = useBuscaPneu()
const avaliacoes = useResumoDaLoja()
const { obterInstitucional } = useConteudo()

const lojas = ref<LojaDoSobre[]>([])

type Dados = { institucional: Institucional | null; erro: ErroDeConteudo | null }

const busca = await useAsyncData<Dados>('institucional', async () => {
  const resultado = await obterInstitucional()
  return resultado.ok
    ? { institucional: resultado.valor, erro: null }
    : { institucional: null, erro: resultado.erro }
})

const institucional = computed(() => busca.data.value?.institucional ?? null)
const erro = computed(() => busca.data.value?.erro ?? null)

const origem = useRequestURL().origin
const seo = computed(() =>
  institucional.value ? metadadosDoInstitucional(institucional.value, origem) : null,
)

useSeoMeta({
  title: () => seo.value?.metadados.titulo ?? 'Sobre nós | TireShop',
  description: () => seo.value?.metadados.descricao,
  robots: () => seo.value?.metadados.robots ?? 'noindex, follow',
})
useHead({
  link: () => (seo.value ? [{ rel: 'canonical', href: seo.value.metadados.canonica }] : []),
  script: () =>
    (seo.value?.metadados.jsonLd ?? []).map((bloco) => ({
      type: 'application/ld+json',
      innerHTML: JSON.stringify(bloco),
    })),
})
</script>

<template>
  <div>
    <FiltroPneusCompacto :opcoes="opcoes" :estado="estadoDaBusca" @buscar="buscar" />
    <div class="ts-container ts-pagina">
      <Migalhas :migalhas="seo?.migalhas ?? MIGALHAS_DO_SOBRE_NOS" />
    </div>
    <template v-if="institucional">
      <SobreHero :abertura="abertura(institucional)" />
      <SobreFatos :fatos="institucional.fatos" />
      <SobreLinha
        v-for="(linha, indice) in linhas(institucional)"
        :key="indice"
        :linha="linha"
        :cinza="indice % 2 === 1"
      />
      <SobreLojas :lojas="lojas" :texto="institucional.lojasTexto" />
      <SobreEstoque
        :titulo="institucional.estoque.titulo"
        :colunas="estoqueEmColunas(institucional)"
        :fotos="institucional.estoque.fotos"
      />
    </template>
    <div v-else-if="erro" class="ts-container ts-pagina ts-sobre-erro">
      <EstadoDeErro :erro="erro" @tentar="busca.refresh()" />
    </div>
    <FaixaAvaliacoes
      v-if="avaliacoes.estado.value === 'sucesso' && avaliacoes.resumo.value"
      :resumo="avaliacoes.resumo.value"
    />
  </div>
</template>
