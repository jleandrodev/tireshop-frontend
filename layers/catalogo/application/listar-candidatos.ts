import { ok, type Result } from '#layers/shared'
import { CriterioDeListagem, type FiltroDoSeletor } from '../domain/criterio-de-listagem'
import type { Faceta, OpcaoDeFaceta } from '../domain/faceta'
import { partesDaMedida, type PartesDaMedida } from '../domain/partes-da-medida'
import type { ErroDeCatalogo, ListaDeProdutos, ProdutoRepository } from '../domain/portas'
import type { ProdutoResumo } from '../domain/produto-resumo'

// T-0806 · REQ-08-03 (docs/domain/catalogo.md: "O seletor do Comparar usa outro caso de uso,
// `listarCandidatos`, que pede até 48 por página pela mesma porta"): a lista marcável do passo
// "1. Escolha os pneus" e as opções dos filtros. Opção com total 0 não vira opção — a não ser a
// que está escolhida, para o `select` não perder o valor quando a combinação fica sem pneu.
//
// Ajuste do cliente (01/12/2026): (a) Largura, Altura e Aro são filtros separados; as opções saem da
// faceta `medida` da API (cada rótulo "225/45 R17" é separado em partes) e cada filtro só mostra o
// que combina com os outros dois escolhidos. A API só filtra pela medida inteira, então, com
// Largura/Altura/Aro escolhidos, o caso de uso faz um segundo pedido com as medidas que combinam
// (a faceta `medida` ignora o próprio filtro, por isso o primeiro pedido já traz todas). (b) Só
// pneus com estoque: o pedido leva `disponibilidade=em_estoque` e a lista ainda descarta, por
// garantia, o que vier sem estoque.
export type OpcoesDoSeletor = {
  readonly largura: readonly OpcaoDeFaceta[]
  readonly altura: readonly OpcaoDeFaceta[]
  readonly aro: readonly OpcaoDeFaceta[]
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

type ChaveDeMedida = keyof PartesDaMedida
const CHAVES_DE_MEDIDA: readonly ChaveDeMedida[] = ['largura', 'altura', 'aro']

type MedidaDaFaceta = { readonly opcao: OpcaoDeFaceta; readonly partes: PartesDaMedida }

function medidasDaFaceta(facetas: readonly Faceta[]): readonly MedidaDaFaceta[] {
  const faceta = facetas.find((item) => item.chave === 'medida')
  return (faceta?.opcoes ?? []).flatMap((opcao) => {
    const partes = partesDaMedida(opcao.rotulo)
    return opcao.total > 0 && partes ? [{ opcao, partes }] : []
  })
}

function combina(medida: MedidaDaFaceta, filtro: FiltroDoSeletor, ignorar?: ChaveDeMedida) {
  return CHAVES_DE_MEDIDA.every((chave) => {
    const escolhido = filtro[chave]?.trim()
    return chave === ignorar || !escolhido || medida.partes[chave] === escolhido
  })
}

function porNumero(a: string, b: string): number {
  return a.localeCompare(b, 'pt-BR', { numeric: true })
}

function opcoesDeMedida(
  medidas: readonly MedidaDaFaceta[],
  filtro: FiltroDoSeletor,
  chave: ChaveDeMedida,
): readonly OpcaoDeFaceta[] {
  const totais = new Map<string, number>()
  for (const medida of medidas.filter((item) => combina(item, filtro, chave))) {
    const valor = medida.partes[chave]
    totais.set(valor, (totais.get(valor) ?? 0) + medida.opcao.total)
  }
  const escolhido = filtro[chave]?.trim()
  if (escolhido && !totais.has(escolhido)) totais.set(escolhido, 0)
  return [...totais.keys()]
    .sort(porNumero)
    .map((valor) => ({ valor, rotulo: valor, total: totais.get(valor)! }))
}

function opcoesDeFaceta(
  facetas: readonly Faceta[],
  chave: 'marca' | 'preco',
  escolhido: string | undefined,
): readonly OpcaoDeFaceta[] {
  const faceta = facetas.find((item) => item.chave === chave)
  return (faceta?.opcoes ?? []).filter(
    (opcao) => opcao.total > 0 || opcao.valor === escolhido?.trim(),
  )
}

export function criarListarCandidatos(produtos: ProdutoRepository): ListarCandidatos {
  return async (filtro) => {
    const { marca, preco } = filtro
    const primeira = await produtos.listar(CriterioDeListagem.doSeletor({ marca, preco }))
    if (!primeira.ok) return primeira

    const medidas = medidasDaFaceta(primeira.valor.facetas)
    const comMedida = CHAVES_DE_MEDIDA.some((chave) => filtro[chave]?.trim())
    let lista: ListaDeProdutos = primeira.valor
    let itens: readonly ProdutoResumo[] = primeira.valor.itens

    if (comMedida) {
      const rotulos = medidas
        .filter((medida) => combina(medida, filtro))
        .map((medida) => medida.opcao.valor)
      if (rotulos.length === 0) {
        itens = []
      } else {
        const segunda = await produtos.listar(
          CriterioDeListagem.doSeletor({ medidas: rotulos, marca, preco }),
        )
        if (!segunda.ok) return segunda
        lista = segunda.valor
        itens = segunda.valor.itens
      }
    }

    return ok({
      itens: itens.filter((item) => item.disponibilidade === 'em_estoque'),
      opcoes: {
        largura: opcoesDeMedida(medidas, filtro, 'largura'),
        altura: opcoesDeMedida(medidas, filtro, 'altura'),
        aro: opcoesDeMedida(medidas, filtro, 'aro'),
        marca: opcoesDeFaceta(lista.facetas, 'marca', marca),
        preco: opcoesDeFaceta(lista.facetas, 'preco', preco),
      },
    })
  }
}
