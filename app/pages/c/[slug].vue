<script setup lang="ts">
import '~/assets/css/catalogo.css'
import { Slug } from '~~/layers/shared'
import { useCatalogo, useListagem, type Categoria } from '~~/layers/catalogo'

// T-0316 · REQ-03-01, REQ-03-02, REQ-03-10, REQ-03-12, REQ-03-13, REQ-03-14, REQ-03-16: a página
// da categoria — topo, facetas, vitrine e paginação. Slug inválido ou categoria inexistente
// (`CategoriaNaoEncontrada`) vira 404 (`app/error.vue` já trata, T-0213): mesmo idioma de
// qualquer página de contexto que recebe `NaoEncontrado` de um caso de uso.
const route = useRoute()
const parametro = route.params.slug as string

const { obterCategoria } = useCatalogo()

const { data: categoria } = await useAsyncData<Categoria | null>(
  `categoria:${parametro}`,
  async () => {
    const slug = Slug.de(parametro)
    if (!slug.ok) return null
    const resultado = await obterCategoria(slug.valor)
    return resultado.ok ? resultado.valor : null
  },
)

if (!categoria.value) {
  throw createError({ statusCode: 404, statusMessage: 'Categoria não encontrada' })
}
const categoriaResolvida: Categoria = categoria.value

const { criterio, lista, erro, estado, alternar, ordenar, irParaPagina, limpar, tentarDeNovo } =
  useListagem(parametro)

function hrefDaPagina(pagina: number): string {
  return `?${criterio.value.irParaPagina(pagina).paraQuery().toString()}`
}
</script>

<template>
  <div class="ts-container ts-pagina ts-categoria">
    <TopoCategoria
      :categoria="categoriaResolvida"
      :total="lista?.paginacao.total ?? 0"
      :pagina="lista?.paginacao.pagina ?? 1"
      :total-paginas="lista?.paginacao.totalPaginas ?? 1"
    />
    <div class="ts-categoria__layout">
      <aside class="ts-categoria__lateral" aria-label="Filtros">
        <FacetasListagem
          :facetas="lista?.facetas ?? []"
          :criterio="criterio"
          @alternar="alternar"
          @limpar="limpar"
        />
      </aside>
      <div class="ts-categoria__principal">
        <OrdenacaoListagem
          v-if="lista"
          :ordenacoes="lista.ordenacoes"
          :ordem-atual="criterio.ordem"
          @ordenar="ordenar"
        />
        <VitrineProdutos
          :estado="estado"
          :lista="lista"
          :erro="erro"
          @tentar="tentarDeNovo"
          @limpar="limpar"
        />
        <Paginacao
          v-if="estado === 'sucesso' && lista"
          :pagina-atual="lista.paginacao.pagina"
          :total-paginas="lista.paginacao.totalPaginas"
          :href="hrefDaPagina"
          @ir="irParaPagina"
        />
      </div>
    </div>
  </div>
</template>
