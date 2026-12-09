// T-0304 · REQ-03-06, REQ-03-09 (docs/domain/catalogo.md): combina categoria, facetas marcadas,
// ordem e página — a URL é a fonte da verdade (`paraQuery`/`deQuery`), nunca um estado escondido.
// Imutável: cada operação devolve um novo critério.
export type Ordenacao = 'mais_vendidos' | 'menor_preco' | 'maior_preco' | 'melhor_avaliados'

const ORDENS_VALIDAS: readonly Ordenacao[] = [
  'mais_vendidos',
  'menor_preco',
  'maior_preco',
  'melhor_avaliados',
]
const ORDEM_PADRAO: Ordenacao = 'mais_vendidos'
const PAGINA_PADRAO = 1

export const POR_PAGINA = 12

// T-0806 · REQ-08-03: o seletor do Comparar lista até 48 pneus de uma vez, pela mesma porta
// (`listarProdutos`, da listagem, continua limitado a 12). Acima de 48 numa medida, ver Pendências.
export const POR_PAGINA_DO_SELETOR = 48

// T-0902 · REQ-09-04: as vitrines que o comercial monta na API (hoje, só "ofertas", da Home). A
// escolha dos produtos é do backend; o frontend só pede a vitrine pelo nome, com o tamanho dela.
export type Vitrine = 'ofertas'

/** "Ofertas da semana": 8 produtos (2 linhas de 4 no computador). */
export const POR_PAGINA_DA_VITRINE = 8

/** Os filtros que o cliente vê no seletor do Comparar: Largura, Altura e Aro separados (cliente,
 *  01/12/2026: um `select` só de medidas vira número muito grande de opções), Marca e Preço à
 *  vista. Valor vazio é "todos". */
export type FiltroDoSeletor = {
  readonly largura?: string
  readonly altura?: string
  readonly aro?: string
  readonly marca?: string
  readonly preco?: string
}

/** O que o seletor pede à API: as medidas (rótulos, ex.: "225/45 R17") que combinam com
 *  Largura/Altura/Aro escolhidos, mais marca e faixa de preço. */
export type PedidoDoSeletor = {
  readonly medidas?: readonly string[]
  readonly marca?: string
  readonly preco?: string
}

/** Só pneus com estoque aparecem no Comparar (cliente, 01/12/2026). */
export const DISPONIBILIDADE_DO_SELETOR = 'em_estoque'

function ehOrdemValida(valor: string): valor is Ordenacao {
  return (ORDENS_VALIDAS as readonly string[]).includes(valor)
}

export class CriterioDeListagem {
  private constructor(
    readonly categoria: string | undefined,
    readonly facetas: ReadonlyMap<string, ReadonlySet<string>>,
    readonly ordem: Ordenacao,
    readonly pagina: number,
    readonly porPagina: number,
    /** T-0902: critério de vitrine — sem categoria, sem facetas, sem ordem nem página. */
    readonly vitrine?: Vitrine,
  ) {}

  // `porPagina` não vem da URL (`paraQuery`/`deQuery` não o incluem): quem escolhe é o caso de
  // uso que monta o critério (T-0306: `listarProdutos` sempre pede 12; o comparador, 48 — mesma
  // porta, cada caso de uso com o próprio limite), não a tela.
  static inicial(categoria?: string, porPagina: number = POR_PAGINA): CriterioDeListagem {
    return new CriterioDeListagem(categoria, new Map(), ORDEM_PADRAO, PAGINA_PADRAO, porPagina)
  }

  /** T-0902 · REQ-09-04: o critério de uma vitrine (`GET /produtos?vitrine=ofertas&porPagina=8`). */
  static daVitrine(
    vitrine: Vitrine,
    porPagina: number = POR_PAGINA_DA_VITRINE,
  ): CriterioDeListagem {
    return new CriterioDeListagem(
      undefined,
      new Map(),
      ORDEM_PADRAO,
      PAGINA_PADRAO,
      porPagina,
      vitrine,
    )
  }

  /** O critério do seletor do Comparar: sem categoria, 48 por página, só com estoque
   *  (`disponibilidade=em_estoque`) e só os filtros escolhidos (filtro vazio não vai à API). */
  static doSeletor(pedido: PedidoDoSeletor): CriterioDeListagem {
    let criterio = CriterioDeListagem.inicial(undefined, POR_PAGINA_DO_SELETOR)
    for (const medida of pedido.medidas ?? []) criterio = criterio.alternar('medida', medida)
    for (const chave of ['marca', 'preco'] as const) {
      const valor = pedido[chave]?.trim()
      if (valor) criterio = criterio.alternar(chave, valor)
    }
    return criterio.alternar('disponibilidade', DISPONIBILIDADE_DO_SELETOR)
  }

  alternar(chave: string, valor: string): CriterioDeListagem {
    const valores = new Set(this.facetas.get(chave) ?? [])
    if (valores.has(valor)) valores.delete(valor)
    else valores.add(valor)

    const facetas = new Map(this.facetas)
    if (valores.size === 0) facetas.delete(chave)
    else facetas.set(chave, valores)

    return new CriterioDeListagem(
      this.categoria,
      facetas,
      this.ordem,
      PAGINA_PADRAO,
      this.porPagina,
    )
  }

  comOrdem(ordem: Ordenacao): CriterioDeListagem {
    return new CriterioDeListagem(
      this.categoria,
      this.facetas,
      ordem,
      PAGINA_PADRAO,
      this.porPagina,
    )
  }

  comPorPagina(porPagina: number): CriterioDeListagem {
    return new CriterioDeListagem(this.categoria, this.facetas, this.ordem, this.pagina, porPagina)
  }

  irParaPagina(pagina: number): CriterioDeListagem {
    if (!Number.isInteger(pagina) || pagina < 1) return this
    return new CriterioDeListagem(this.categoria, this.facetas, this.ordem, pagina, this.porPagina)
  }

  limpar(): CriterioDeListagem {
    return new CriterioDeListagem(
      this.categoria,
      new Map(),
      this.ordem,
      PAGINA_PADRAO,
      this.porPagina,
    )
  }

  temFiltro(): boolean {
    return this.facetas.size > 0
  }

  paraQuery(): URLSearchParams {
    const query = new URLSearchParams()
    for (const [chave, valores] of this.facetas) {
      for (const valor of valores) query.append(chave, valor)
    }
    if (this.ordem !== ORDEM_PADRAO) query.set('ordem', this.ordem)
    if (this.pagina !== PAGINA_PADRAO) query.set('pagina', String(this.pagina))
    return query
  }

  static deQuery(
    query: URLSearchParams,
    categoria?: string,
    porPagina: number = POR_PAGINA,
  ): CriterioDeListagem {
    const facetas = new Map<string, Set<string>>()
    let ordem = ORDEM_PADRAO
    let pagina = PAGINA_PADRAO

    for (const [chave, valor] of query.entries()) {
      if (chave === 'ordem') {
        if (ehOrdemValida(valor)) ordem = valor
        continue
      }
      if (chave === 'pagina') {
        const numero = Number(valor)
        if (Number.isInteger(numero) && numero >= 1) pagina = numero
        continue
      }
      const valores = facetas.get(chave) ?? new Set<string>()
      valores.add(valor)
      facetas.set(chave, valores)
    }

    return new CriterioDeListagem(categoria, facetas, ordem, pagina, porPagina)
  }
}
