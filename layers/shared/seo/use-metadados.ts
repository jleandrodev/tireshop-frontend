import { computed } from 'vue'
import { cabecaDaPagina } from './cabeca'
import type { Metadados } from './metadados'
import { ehIndexavel, origemDoSite } from './robots'

// T-1302 · REQ-13-02 (ADR 0011): o único ponto que aplica `<head>` de SEO — nenhuma página escreve
// `robots`, canônica ou JSON-LD direto. `useRuntimeConfig`, `useSeoMeta` e `useHead` chegam pelo
// auto-import do Nuxt (como `useAsyncData` nos composables dos contextos): importar `#imports`
// aqui quebraria quem importa a API pública do kernel fora do Nuxt (testes de unidade).

/** A origem usada na canônica, no JSON-LD e no sitemap (`NUXT_PUBLIC_SITE_URL`), não a da
 *  requisição: atrás de um proxy ou em homologação, o endereço pedido não é o oficial. */
export function useOrigemDoSite(): string {
  return origemDoSite(String(useRuntimeConfig().public.siteUrl))
}

export function useMetadados(
  fonte: () => Metadados | null | undefined,
  opcoes: { readonly tituloPadrao?: string } = {},
): void {
  const indexavel = ehIndexavel(useRuntimeConfig().public.indexavel)
  const cabeca = computed(() =>
    cabecaDaPagina(fonte(), { indexavel, tituloPadrao: opcoes.tituloPadrao ?? 'TireShop' }),
  )

  useSeoMeta({
    title: () => cabeca.value.titulo,
    description: () => cabeca.value.descricao,
    robots: () => cabeca.value.robots,
  })
  useHead({
    link: () => (cabeca.value.canonica ? [{ rel: 'canonical', href: cabeca.value.canonica }] : []),
    script: () =>
      cabeca.value.jsonLd.map((bloco) => ({ type: 'application/ld+json', innerHTML: bloco })),
  })
}
