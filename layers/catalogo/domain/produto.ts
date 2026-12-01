import type { Dinheiro, HtmlSeguro, Imagem, Migalha } from '#layers/shared'
import type { Giro360 } from './giro-360'
import type { IndiceCarga, IndiceVelocidade } from './indices'
import type { Preco } from './preco'
import type { Disponibilidade, ProdutoResumo, SeloFrete } from './produto-resumo'

// T-0401 · REQ-04-03, REQ-04-04, REQ-04-15, REQ-04-20 (docs/domain/catalogo.md): o `Produto`
// completo, da página de produto. Montado de partes já válidas (Preco, Imagem, Giro360, índices,
// HtmlSeguro — cada uma validou na própria criação), por isso `de()` não devolve `Result`: o
// agregado só junta e responde o que a página pode mostrar, sem `if` de disponibilidade
// espalhado pelas telas. Imutável (`Object.freeze`); `paraDados()` é o caminho de volta, usado
// pelo payload do Nuxt (app/plugins/00.payload.ts) para atravessar do servidor ao navegador.
export type ProdutoNaoEncontrado = {
  readonly tipo: 'ProdutoNaoEncontrado'
  readonly id: string
}

export type MarcaDoProduto = { readonly slug: string; readonly nome: string }
export type DepartamentoDoProduto = { readonly slug: string; readonly nome: string }
export type MedidaDoProduto = {
  readonly largura: number
  readonly altura: number
  readonly aro: string
  readonly rotulo: string
}

export type FormaDePagamento = {
  readonly rotulo: string
  readonly parcelas: number
  readonly valorParcela: Dinheiro
  readonly observacao?: string
}

export type LinhaDaFicha = { readonly rotulo: string; readonly valor: string }

export type VeiculoCompativel = {
  readonly fabricante: string
  readonly modelo: string
  readonly versao: string
  readonly ano: string
}

export type PerguntaDoProduto = { readonly pergunta: string; readonly resposta: HtmlSeguro }

export type SeoDoProduto = { readonly titulo: string; readonly descricao: string }

// T-0802: `runFlat` e `desenho` (já no contrato, `ProdutoResumo`) entram com o Comparar, que os
// mostra em linha própria. `desenho` ausente (`null` na API) fica `undefined`.
export type DadosDoProduto = {
  readonly id: string
  readonly slug: string
  readonly nome: string
  readonly marca: MarcaDoProduto
  readonly medida: MedidaDoProduto
  readonly departamento: DepartamentoDoProduto
  readonly imagem: Imagem
  readonly disponibilidade: Disponibilidade
  readonly promocao: boolean
  readonly tem360: boolean
  readonly runFlat: boolean
  readonly desenho?: string
  readonly preco?: Preco
  readonly nota?: number
  readonly totalAvaliacoes?: number
  readonly frete?: SeloFrete
  readonly ean?: string
  readonly originalDe?: string
  readonly indiceCarga?: IndiceCarga
  readonly indiceVelocidade?: IndiceVelocidade
  readonly galeria: readonly Imagem[]
  readonly giro360?: Giro360
  readonly descricao: HtmlSeguro
  readonly ficha: readonly LinhaDaFicha[]
  readonly inmetro?: Imagem
  readonly veiculos: readonly VeiculoCompativel[]
  readonly garantia?: string
  readonly formasPagamento: readonly FormaDePagamento[]
  readonly previsaoChegada?: string
  readonly migalhas: readonly Migalha[]
  readonly perguntas: readonly PerguntaDoProduto[]
  readonly seo: SeoDoProduto
}

/** Acima disto, os veículos compatíveis ganham a busca por modelo (REQ-04-15). */
export const LIMITE_SEM_BUSCA_DE_VEICULOS = 8

export class Produto {
  readonly id: string
  readonly slug: string
  readonly nome: string
  readonly marca: MarcaDoProduto
  readonly medida: MedidaDoProduto
  readonly departamento: DepartamentoDoProduto
  readonly imagem: Imagem
  readonly disponibilidade: Disponibilidade
  readonly promocao: boolean
  readonly tem360: boolean
  readonly runFlat: boolean
  readonly desenho?: string
  readonly preco?: Preco
  readonly nota?: number
  readonly totalAvaliacoes?: number
  readonly frete?: SeloFrete
  readonly ean?: string
  readonly originalDe?: string
  readonly indiceCarga?: IndiceCarga
  readonly indiceVelocidade?: IndiceVelocidade
  readonly galeria: readonly Imagem[]
  readonly giro360?: Giro360
  readonly descricao: HtmlSeguro
  readonly ficha: readonly LinhaDaFicha[]
  readonly inmetro?: Imagem
  readonly veiculos: readonly VeiculoCompativel[]
  readonly garantia?: string
  readonly formasPagamento: readonly FormaDePagamento[]
  readonly previsaoChegada?: string
  readonly migalhas: readonly Migalha[]
  readonly perguntas: readonly PerguntaDoProduto[]
  readonly seo: SeoDoProduto

  private constructor(dados: DadosDoProduto) {
    this.id = dados.id
    this.slug = dados.slug
    this.nome = dados.nome
    this.marca = dados.marca
    this.medida = dados.medida
    this.departamento = dados.departamento
    this.imagem = dados.imagem
    this.disponibilidade = dados.disponibilidade
    this.promocao = dados.promocao
    this.tem360 = dados.tem360
    this.runFlat = dados.runFlat
    this.desenho = dados.desenho
    this.preco = dados.preco
    this.nota = dados.nota
    this.totalAvaliacoes = dados.totalAvaliacoes
    this.frete = dados.frete
    this.ean = dados.ean
    this.originalDe = dados.originalDe
    this.indiceCarga = dados.indiceCarga
    this.indiceVelocidade = dados.indiceVelocidade
    this.galeria = [...dados.galeria]
    this.giro360 = dados.giro360
    this.descricao = dados.descricao
    this.ficha = [...dados.ficha]
    this.inmetro = dados.inmetro
    this.veiculos = [...dados.veiculos]
    this.garantia = dados.garantia
    this.formasPagamento = [...dados.formasPagamento]
    this.previsaoChegada = dados.previsaoChegada
    this.migalhas = [...dados.migalhas]
    this.perguntas = [...dados.perguntas]
    this.seo = dados.seo
    Object.freeze(this)
  }

  static de(dados: DadosDoProduto): Produto {
    return new Produto(dados)
  }

  paraDados(): DadosDoProduto {
    return {
      id: this.id,
      slug: this.slug,
      nome: this.nome,
      marca: this.marca,
      medida: this.medida,
      departamento: this.departamento,
      imagem: this.imagem,
      disponibilidade: this.disponibilidade,
      promocao: this.promocao,
      tem360: this.tem360,
      runFlat: this.runFlat,
      desenho: this.desenho,
      preco: this.preco,
      nota: this.nota,
      totalAvaliacoes: this.totalAvaliacoes,
      frete: this.frete,
      ean: this.ean,
      originalDe: this.originalDe,
      indiceCarga: this.indiceCarga,
      indiceVelocidade: this.indiceVelocidade,
      galeria: this.galeria,
      giro360: this.giro360,
      descricao: this.descricao,
      ficha: this.ficha,
      inmetro: this.inmetro,
      veiculos: this.veiculos,
      garantia: this.garantia,
      formasPagamento: this.formasPagamento,
      previsaoChegada: this.previsaoChegada,
      migalhas: this.migalhas,
      perguntas: this.perguntas,
      seo: this.seo,
    }
  }

  /** Comprar, quantidade e CEP só existem em estoque (RF-08). */
  podeComprar(): boolean {
    return this.disponibilidade === 'em_estoque'
  }

  /** Sem estoque, a página não mostra preço nem formas de pagamento (RF-08). */
  mostraPreco(): boolean {
    return this.disponibilidade === 'em_estoque' && this.preco !== undefined
  }

  /** Com giro 360°, a galeria abre nele (RT45). */
  abreNoGiro(): boolean {
    return this.giro360 !== undefined
  }

  temSeloOriginal(): boolean {
    return this.originalDe !== undefined
  }

  // T-0711 · CA-07-07 (módulo 07): `{ nota, total: 0 }` também é "sem avaliação" — sem estrelas
  // no título, sem âncora e sem seção.
  temAvaliacao(): boolean {
    return this.nota !== undefined && (this.totalAvaliacoes ?? 0) > 0
  }

  /** "Índice 91V: até 615 kg por pneu e 240 km/h"; sem um dos dois índices, nada. */
  fraseDosIndices(): string | undefined {
    if (!this.indiceCarga || !this.indiceVelocidade) return undefined
    const { codigo: carga, kg } = this.indiceCarga
    const { codigo: velocidade, kmh } = this.indiceVelocidade
    return `Índice ${carga}${velocidade}: até ${kg} kg por pneu e ${kmh} km/h`
  }

  mostraBuscaDeVeiculos(): boolean {
    return this.veiculos.length > LIMITE_SEM_BUSCA_DE_VEICULOS
  }

  /** Filtra pelo modelo, sem diferenciar maiúsculas; termo vazio devolve todos. */
  veiculosCom(termo: string): readonly VeiculoCompativel[] {
    const procurado = termo.trim().toLocaleLowerCase('pt-BR')
    if (!procurado) return this.veiculos
    return this.veiculos.filter((veiculo) =>
      veiculo.modelo.toLocaleLowerCase('pt-BR').includes(procurado),
    )
  }

  /** O mesmo produto na forma publicada para card, carrinho e outros contextos. */
  resumo(): ProdutoResumo {
    return {
      id: this.id,
      slug: this.slug,
      nome: this.nome,
      imagem: this.imagem,
      disponibilidade: this.disponibilidade,
      promocao: this.promocao,
      tem360: this.tem360,
      preco: this.preco,
      nota: this.nota,
      totalAvaliacoes: this.totalAvaliacoes,
      frete: this.frete,
    }
  }
}
