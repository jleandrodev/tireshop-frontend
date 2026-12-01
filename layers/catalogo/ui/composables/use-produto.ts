import type { Produto } from '../../domain/produto'
import { useCatalogo } from './use-catalogo'

// T-0425 · REQ-04-01, REQ-04-24 (ADR 0007, ADR 0010): a página de produto busca o produto no
// servidor, com `useAsyncData` de chave pelo código. Código inexistente (`ProdutoNaoEncontrado`)
// vira 404 com a página de não encontrado (`app/error.vue`); qualquer outra falha, a página de
// erro. O produto não vai para store: fica no payload do Nuxt.
type DadosDoProduto = { produto: Produto | null; naoEncontrado: boolean }

export async function useProduto(id: string): Promise<Produto> {
  const { obterProduto } = useCatalogo()

  const { data } = await useAsyncData<DadosDoProduto>(`produto:${id}`, async () => {
    const resultado = await obterProduto(id)
    return resultado.ok
      ? { produto: resultado.valor, naoEncontrado: false }
      : { produto: null, naoEncontrado: resultado.erro.tipo === 'ProdutoNaoEncontrado' }
  })

  const produto = data.value?.produto
  if (produto) return produto

  if (data.value?.naoEncontrado) {
    throw createError({ statusCode: 404, statusMessage: 'Produto não encontrado', fatal: true })
  }
  throw createError({ statusCode: 500, statusMessage: 'Falha ao carregar o produto', fatal: true })
}
