import { ok, type Result } from '#layers/shared'
import { CriterioDeListagem, type FiltroDoSeletor } from '../domain/criterio-de-listagem'
import type { OpcaoDeFaceta } from '../domain/faceta'
import type { ErroDeCatalogo, ProdutoRepository } from '../domain/portas'
import type { ProdutoResumo } from '../domain/produto-resumo'

// T-0806 · REQ-08-03 (docs/domain/catalogo.md: "O seletor do Comparar usa outro caso de uso,
// `listarCandidatos`, que pede até 48 por página pela mesma porta"): a lista marcável do passo
// "1. Escolha os pneus" e as opções dos três filtros, tiradas das facetas `medida`, `marca` e
// `preco` da própria resposta. Opção com total 0 não vira opção — a não ser a que está escolhida,
// para o `select` não perder o valor quando a combinação fica sem pneu.
export type OpcoesDoSeletor = {
  readonly medida: readonly OpcaoDeFaceta[]
  readonly marca: readonly OpcaoDeFaceta[]
  readonly preco: readonly OpcaoDeFaceta[]
}

export type Candidatos = {
  readonly itens: readonly ProdutoResumo[]
  readonly opcoes: OpcoesDoSeletor
}

export type ListarCandidatos = (
  filtro: FiltroDoSeletor,
) => Promise<Result<Candidatos, ErroDeCatalogo>>

type ChaveDoSeletor = keyof OpcoesDoSeletor

export function criarListarCandidatos(produtos: ProdutoRepository): ListarCandidatos {
  return async (filtro) => {
    const resultado = await produtos.listar(CriterioDeListagem.doSeletor(filtro))
    if (!resultado.ok) return resultado

    const { itens, facetas } = resultado.valor
    const opcoesDe = (chave: ChaveDoSeletor): readonly OpcaoDeFaceta[] => {
      const escolhido = filtro[chave]?.trim()
      const faceta = facetas.find((item) => item.chave === chave)
      return (faceta?.opcoes ?? []).filter((opcao) => opcao.total > 0 || opcao.valor === escolhido)
    }

    return ok({
      itens,
      opcoes: { medida: opcoesDe('medida'), marca: opcoesDe('marca'), preco: opcoesDe('preco') },
    })
  }
}
