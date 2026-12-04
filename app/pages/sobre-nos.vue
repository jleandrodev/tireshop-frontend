<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/institucional.css'
import { useMetadados, useOrigemDoSite } from '~~/layers/shared'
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
import { useLojasDoSite, type LojaResumo } from '~~/layers/lojas'

// T-1108 · REQ-11-01, REQ-11-02, REQ-11-03, REQ-11-06, REQ-11-07, REQ-11-09, REQ-11-11,
// REQ-11-12: o Sobre nós, em formato de landing page. Compõe Conteúdo (hero, fatos, linhas,
// lojas, estoque, metadados), Catálogo (o filtro compacto do topo) e Avaliações (a faixa antes do
// rodapé). O conteúdo vem de `GET /institucional`, no servidor (SEO); falha vira o estado de erro
// com "Tentar de novo", e a página responde 200.
// T-1215 · REQ-12-26: os cartões das lojas vêm de `GET /lojas` (contexto Lojas), pela mesma busca
// do mega menu do layout (`useLojasDoSite`, um pedido só), convertidos aqui para `LojaDoSobre` —
// Conteúdo não importa Lojas. Sem lojas (falha ou lista vazia), a seção fica só com o texto de
// apoio e "Ver todas as lojas" (CA-11-09).
const { opcoes, estado: estadoDaBusca, buscar } = useBuscaPneu()
const avaliacoes = useResumoDaLoja()
const { obterInstitucional } = useConteudo()

const lojasDoSite = useLojasDoSite()

function paraOSobre(loja: LojaResumo): LojaDoSobre {
  return {
    slug: loja.slug,
    nome: loja.nome,
    telefone: loja.contato.telefone,
    endereco: loja.endereco.paraDados(),
    horario: loja.horario.linhas,
    servicos: loja.servicos,
    foto: loja.foto,
  }
}

const lojas = computed(() => lojasDoSite.lojas.value.map(paraOSobre))

type Dados = { institucional: Institucional | null; erro: ErroDeConteudo | null }

const busca = await useAsyncData<Dados>('institucional', async () => {
  const resultado = await obterInstitucional()
  return resultado.ok
    ? { institucional: resultado.valor, erro: null }
    : { institucional: null, erro: resultado.erro }
})

const institucional = computed(() => busca.data.value?.institucional ?? null)
const erro = computed(() => busca.data.value?.erro ?? null)

const origem = useOrigemDoSite()
const seo = computed(() =>
  institucional.value ? metadadosDoInstitucional(institucional.value, origem) : null,
)

useMetadados(() => seo.value?.metadados, { tituloPadrao: 'Sobre nós | TireShop' })
</script>

<template>
  <div>
    <FiltroPneusCompacto :opcoes="opcoes" :estado="estadoDaBusca" @buscar="buscar" />
    <div class="ts-container ts-pagina">
      <Migalhas :migalhas="seo?.migalhas ?? MIGALHAS_DO_SOBRE_NOS" />
    </div>
    <template v-if="institucional">
      <SobreBanner />
      <SobreFatos :fatos="institucional.fatos" />
      <SobreHero :abertura="abertura(institucional)" />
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
