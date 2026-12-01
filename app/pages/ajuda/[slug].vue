<script setup lang="ts">
import { computed } from 'vue'
import '~/assets/css/institucional.css'
import { formatarData } from '~~/layers/shared'
import {
  menuDePoliticas,
  metadadosDaPolitica,
  textoDeContato,
  useConteudo,
  useNavegacao,
  type ErroDeConteudo,
  type PaginaNaoEncontrada,
  type Politica,
  type ResumoDePolitica,
} from '~~/layers/conteudo'
import { useBuscaPneu } from '~~/layers/catalogo'
import { useResumoDaLoja } from '~~/layers/avaliacoes'

// T-1012 · REQ-10-01, REQ-10-03, REQ-10-07, REQ-10-09, REQ-10-10, REQ-10-11, REQ-10-12: a página
// de política. Compõe Conteúdo (menu, texto, contato, metadados), Catálogo (o filtro compacto do
// topo) e Avaliações (a faixa antes do rodapé). A lista do menu e a política vêm de dois
// `useAsyncData` independentes, os dois no servidor (o texto e os links do menu vão no HTML): a
// falha de um não derruba o outro. Política inexistente (`PaginaNaoEncontrada`) vira 404
// (`app/error.vue`). Ao trocar de política pelo menu (`NuxtLink`), a página nova só entra quando
// os dados dela chegam — o texto anterior fica visível até lá (o `Suspense` do `NuxtPage`).
//
// `useNavegacao()` vem antes de qualquer `await` (reaproveita a busca do layout, como a Home).
const route = useRoute()
const slug = String(route.params.slug ?? '')

const { navegacao } = useNavegacao()
const { opcoes, estado: estadoDaBusca, buscar } = useBuscaPneu()
const avaliacoes = useResumoDaLoja()
const { listarPoliticas, obterPolitica } = useConteudo()

type DadosDaLista = { itens: ResumoDePolitica[]; erro: ErroDeConteudo | null }
type DadosDaPolitica = {
  politica: Politica | null
  erro: PaginaNaoEncontrada | ErroDeConteudo | null
}

const lista = useAsyncData<DadosDaLista>('politicas', async () => {
  const resultado = await listarPoliticas()
  return resultado.ok ? { itens: resultado.valor, erro: null } : { itens: [], erro: resultado.erro }
})

const busca = useAsyncData<DadosDaPolitica>(`politica:${slug}`, async () => {
  const resultado = await obterPolitica(slug)
  return resultado.ok
    ? { politica: resultado.valor, erro: null }
    : { politica: null, erro: resultado.erro }
})

await Promise.all([lista, busca])

if (busca.data.value?.erro?.tipo === 'PaginaNaoEncontrada') {
  throw createError({ statusCode: 404, statusMessage: 'Página não encontrada' })
}

const politica = computed(() => busca.data.value?.politica ?? null)
const erroDaPolitica = computed<ErroDeConteudo | null>(() => {
  const erro = busca.data.value?.erro
  return erro && erro.tipo !== 'PaginaNaoEncontrada' ? erro : null
})

const itensDoMenu = computed(() => menuDePoliticas(lista.data.value?.itens ?? [], slug))
const estadoDoMenu = computed(() => {
  if (lista.pending.value) return 'carregando'
  return lista.data.value?.erro ? 'erro' : 'sucesso'
})

const contato = computed(() => navegacao.value?.contato ?? null)
const textoDoContato = computed(() =>
  politica.value ? textoDeContato(politica.value, contato.value) : null,
)

const origem = useRequestURL().origin
const seo = computed(() => (politica.value ? metadadosDaPolitica(politica.value, origem) : null))

useSeoMeta({
  title: () => seo.value?.metadados.titulo ?? 'Políticas e ajuda | TireShop',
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
      <Migalhas :migalhas="seo?.migalhas ?? [{ rotulo: 'Ajuda', href: null }]" />
      <div class="ts-politica">
        <MenuPoliticas
          :itens="itensDoMenu"
          :estado="estadoDoMenu"
          :erro="lista.data.value?.erro ?? null"
          :contato="contato"
          @tentar="lista.refresh()"
        />
        <article v-if="politica" class="ts-politica__corpo">
          <header class="ts-politica__cabeca">
            <p class="ts-politica__eyebrow">Políticas e ajuda</p>
            <h1>{{ politica.titulo }}</h1>
            <p class="ts-politica__data">
              Atualizado em {{ formatarData(politica.atualizadoEm, { ano: true }) }}
            </p>
          </header>
          <BlocosDeTexto :blocos="politica.blocos" prefixo-id="pol" />
          <BlocoContato v-if="textoDoContato" :texto="textoDoContato" :contato="contato" />
        </article>
        <div v-else-if="erroDaPolitica" class="ts-politica__corpo">
          <EstadoDeErro :erro="erroDaPolitica" @tentar="busca.refresh()" />
        </div>
      </div>
    </div>
    <FaixaAvaliacoes
      v-if="avaliacoes.estado.value === 'sucesso' && avaliacoes.resumo.value"
      :resumo="avaliacoes.resumo.value"
    />
  </div>
</template>
