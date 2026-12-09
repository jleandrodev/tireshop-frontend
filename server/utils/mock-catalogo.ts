// T-0311 · REQ-03-05, REQ-03-06, REQ-03-09: filtra, ordena, pagina e conta facetas sobre
// mocks/fixtures/_base/produtos.json e categorias.json — lógica pura (sem `#imports`, sem
// Nitro), mesmo padrão de `responderFixture` (server/utils/mock.ts). A rota (`produtos.get.ts`)
// é só o invólucro que liga `getQuery` a isto.
export type ProdutoBase = {
  readonly id: string
  readonly marca: { readonly slug: string; readonly nome: string }
  readonly medida: {
    readonly largura: number
    readonly altura: number
    readonly aro: string
    readonly rotulo: string
  }
  readonly departamento: { readonly slug: string; readonly nome: string }
  readonly preco: { readonly aVista: { readonly valor: { readonly centavos: number } } } | null
  readonly avaliacao: { readonly nota: number } | null
  readonly promocao: boolean
  readonly runFlat: boolean
  readonly terreno: string
  readonly desenho: string | null
  readonly disponibilidade?: string
}

export type CategoriaBase = {
  readonly slug: string
  readonly tipo: 'departamento' | 'aro' | 'medida' | 'marca'
  readonly departamento: { readonly slug: string } | null
  readonly busca: {
    readonly largura: number | null
    readonly altura: number | null
    readonly aro: string | null
  }
}

export type FiltrosDeProdutos = {
  categoria?: string
  vitrine?: string
  aro?: readonly string[]
  medida?: readonly string[]
  marca?: readonly string[]
  runflat?: readonly string[]
  terreno?: readonly string[]
  desenho?: readonly string[]
  preco?: readonly string[]
  /** Ajuste do cliente (01/12/2026): `em_estoque` tira da lista e das contagens o que não tem estoque. */
  disponibilidade?: readonly string[]
  ordem?: string
  pagina?: number
  porPagina?: number
}

type OpcaoDeFaceta = { readonly valor: string; readonly rotulo: string; readonly total: number }
type Faceta = {
  readonly chave: string
  readonly rotulo: string
  readonly opcoes: readonly OpcaoDeFaceta[]
}

const ORDENACOES = [
  { valor: 'mais_vendidos', rotulo: 'Mais vendidos' },
  { valor: 'menor_preco', rotulo: 'Menor preço' },
  { valor: 'maior_preco', rotulo: 'Maior preço' },
  { valor: 'melhor_avaliados', rotulo: 'Melhor avaliados' },
] as const

const PADRAO_POR_PAGINA = 12

// T-0806/T-0814 · REQ-08-03 (docs/api/endpoints/catalogo.md: "A faceta de preço devolve faixas
// prontas"): as faixas de `_base/facetas-fixas.json` (o teste confere que batem), com o valor
// "min-max" em reais, como o seletor do Comparar pede (`?preco=0-450`). Sem `max`, 99999, como no
// protótipo. Faixa fechada embaixo e aberta em cima: R$ 450,00 está em "450-550".
export const FAIXAS_DE_PRECO = [
  { rotulo: 'Até R$ 450', min: 0, max: 450 },
  { rotulo: 'R$ 450 a R$ 550', min: 450, max: 550 },
  { rotulo: 'Acima de R$ 550', min: 550, max: 99999 },
] as const

function valorDaFaixa(faixa: { readonly min: number; readonly max: number }): string {
  return `${faixa.min}-${faixa.max}`
}

function precoEmReais(produto: ProdutoBase): number | undefined {
  const centavos = produto.preco?.aVista.valor.centavos
  return centavos === undefined ? undefined : centavos / 100
}

function naFaixa(produto: ProdutoBase, valor: string): boolean {
  const [min, max] = valor.split('-').map(Number)
  const reais = precoEmReais(produto)
  if (reais === undefined || !Number.isFinite(min) || !Number.isFinite(max)) return false
  return reais >= min! && reais < max!
}

function aplicaPreco(
  produtos: readonly ProdutoBase[],
  faixas: readonly string[] | undefined,
): readonly ProdutoBase[] {
  if (!faixas || faixas.length === 0) return produtos
  return produtos.filter((produto) => faixas.some((faixa) => naFaixa(produto, faixa)))
}

function montarFacetaDePreco(produtosParaContar: readonly ProdutoBase[]): Faceta {
  return {
    chave: 'preco',
    rotulo: 'Preço à vista',
    opcoes: FAIXAS_DE_PRECO.map((faixa) => {
      const valor = valorDaFaixa(faixa)
      const total = produtosParaContar.filter((produto) => naFaixa(produto, valor)).length
      return { valor, rotulo: faixa.rotulo, total }
    }).filter((opcao) => opcao.total > 0),
  }
}

/** Ids com letra/hífen (ex.: "4360-sem-estoque") são fixtures de prova de outro módulo, nunca
 *  entram em listagem — o produto "de verdade" com esse mesmo conteúdo tem um id só numérico. */
function ehProdutoDeVerdade(produto: ProdutoBase): boolean {
  return /^\d+$/.test(produto.id)
}

export function encontrarCategoria(
  categorias: readonly CategoriaBase[],
  slug: string,
): CategoriaBase | undefined {
  return categorias.find((categoria) => categoria.slug === slug)
}

function produtosDaCategoria(
  produtos: readonly ProdutoBase[],
  categoria: CategoriaBase,
): readonly ProdutoBase[] {
  switch (categoria.tipo) {
    case 'departamento':
      return produtos.filter(
        (produto) => produto.departamento.slug === categoria.departamento?.slug,
      )
    case 'aro':
      return produtos.filter(
        (produto) =>
          produto.departamento.slug === categoria.departamento?.slug &&
          produto.medida.aro === categoria.busca.aro,
      )
    case 'medida':
      return produtos.filter(
        (produto) =>
          produto.medida.largura === categoria.busca.largura &&
          produto.medida.altura === categoria.busca.altura &&
          produto.medida.aro === categoria.busca.aro,
      )
    case 'marca':
      return produtos.filter((produto) => produto.marca.slug === categoria.slug)
  }
}

const CHAVE_DA_FACETA: Record<
  'aro' | 'medida' | 'marca' | 'runflat' | 'terreno' | 'desenho',
  (produto: ProdutoBase) => string | null
> = {
  aro: (p) => p.medida.aro,
  medida: (p) => p.medida.rotulo,
  marca: (p) => p.marca.slug,
  runflat: (p) => (p.runFlat ? 'Sim' : 'Não'),
  terreno: (p) => p.terreno,
  desenho: (p) => p.desenho,
}

const ROTULO_DA_OPCAO: Record<string, (valor: string, produto: ProdutoBase) => string> = {
  aro: (valor) => `Aro ${valor}`,
  medida: (valor) => valor,
  marca: (_valor, produto) => produto.marca.nome,
  runflat: (valor) => valor,
  terreno: (valor) => valor,
  desenho: (valor) => valor,
}

function aplicaFacetas(
  produtos: readonly ProdutoBase[],
  filtros: FiltrosDeProdutos,
  ignorar?: keyof typeof CHAVE_DA_FACETA | 'preco',
): readonly ProdutoBase[] {
  const disponibilidades = filtros.disponibilidade
  let resultado =
    disponibilidades && disponibilidades.length > 0
      ? produtos.filter((produto) => disponibilidades.includes(produto.disponibilidade ?? ''))
      : produtos
  if (ignorar !== 'preco') resultado = aplicaPreco(resultado, filtros.preco)
  for (const chave of Object.keys(CHAVE_DA_FACETA) as (keyof typeof CHAVE_DA_FACETA)[]) {
    if (chave === ignorar) continue
    const valores = filtros[chave]
    if (!valores || valores.length === 0) continue
    const getValor = CHAVE_DA_FACETA[chave]
    resultado = resultado.filter((produto) => {
      const valor = getValor(produto)
      return valor !== null && valores.includes(valor)
    })
  }
  return resultado
}

function montarFaceta(
  produtosParaContar: readonly ProdutoBase[],
  chave: keyof typeof CHAVE_DA_FACETA,
  rotulo: string,
): Faceta {
  const getValor = CHAVE_DA_FACETA[chave]
  const getRotulo = ROTULO_DA_OPCAO[chave]!
  const contagem = new Map<string, { rotulo: string; total: number }>()

  for (const produto of produtosParaContar) {
    const valor = getValor(produto)
    if (valor === null) continue
    const atual = contagem.get(valor)
    if (atual) atual.total += 1
    else contagem.set(valor, { rotulo: getRotulo(valor, produto), total: 1 })
  }

  const opcoes = [...contagem.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([valor, { rotulo: rotuloOpcao, total }]) => ({ valor, rotulo: rotuloOpcao, total }))

  return { chave, rotulo, opcoes }
}

function montarFacetas(
  produtosDaCategoria: readonly ProdutoBase[],
  filtros: FiltrosDeProdutos,
): Faceta[] {
  const defs: Array<[keyof typeof CHAVE_DA_FACETA | 'preco', string]> = [
    ['aro', 'Aro'],
    ['medida', 'Medida'],
    ['marca', 'Marca'],
    ['preco', 'Preço à vista'],
    ['runflat', 'Run flat'],
    ['terreno', 'Tipo de terreno'],
    ['desenho', 'Desenho'],
  ]
  return defs.map(([chave, rotulo]) => {
    const paraContar = aplicaFacetas(produtosDaCategoria, filtros, chave)
    return chave === 'preco'
      ? montarFacetaDePreco(paraContar)
      : montarFaceta(paraContar, chave, rotulo)
  })
}

function ordenar(
  produtos: readonly ProdutoBase[],
  ordem: string | undefined,
): readonly ProdutoBase[] {
  const copia = [...produtos]
  if (ordem === 'menor_preco') {
    copia.sort(
      (a, b) =>
        (a.preco?.aVista.valor.centavos ?? Infinity) - (b.preco?.aVista.valor.centavos ?? Infinity),
    )
  } else if (ordem === 'maior_preco') {
    copia.sort(
      (a, b) =>
        (b.preco?.aVista.valor.centavos ?? -Infinity) -
        (a.preco?.aVista.valor.centavos ?? -Infinity),
    )
  } else if (ordem === 'melhor_avaliados') {
    copia.sort((a, b) => (b.avaliacao?.nota ?? -Infinity) - (a.avaliacao?.nota ?? -Infinity))
  }
  return copia
}

export function montarListaDeProdutos(
  produtos: readonly ProdutoBase[],
  categorias: readonly CategoriaBase[],
  filtros: FiltrosDeProdutos,
): { ok: true; corpo: ReturnType<typeof montarCorpo> } | { ok: false } {
  const deVerdade = produtos.filter(ehProdutoDeVerdade)

  if (filtros.vitrine === 'ofertas') {
    const itens = deVerdade.filter((produto) => produto.promocao).slice(0, 8)
    return {
      ok: true,
      corpo: montarCorpo(itens, [], { pagina: 1, porPagina: 8, ordem: filtros.ordem }),
    }
  }

  let base: readonly ProdutoBase[] = deVerdade
  if (filtros.categoria) {
    const categoria = encontrarCategoria(categorias, filtros.categoria)
    if (!categoria) return { ok: false }
    base = produtosDaCategoria(deVerdade, categoria)
  }

  const filtrados = aplicaFacetas(base, filtros)
  const ordenados = ordenar(filtrados, filtros.ordem)
  const facetas = montarFacetas(base, filtros)

  return {
    ok: true,
    corpo: montarCorpo(ordenados, facetas, {
      pagina: filtros.pagina,
      porPagina: filtros.porPagina,
      ordem: filtros.ordem,
    }),
  }
}

function montarCorpo(
  itensOrdenados: readonly ProdutoBase[],
  facetas: readonly Faceta[],
  opcoes: { pagina?: number; porPagina?: number; ordem?: string },
) {
  const pagina = opcoes.pagina && opcoes.pagina >= 1 ? opcoes.pagina : 1
  const porPagina = opcoes.porPagina && opcoes.porPagina >= 1 ? opcoes.porPagina : PADRAO_POR_PAGINA
  const total = itensOrdenados.length
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina))
  const inicio = (pagina - 1) * porPagina

  return {
    itens: itensOrdenados.slice(inicio, inicio + porPagina),
    pagina,
    porPagina,
    total,
    totalPaginas,
    ordem: opcoes.ordem ?? 'mais_vendidos',
    ordenacoes: ORDENACOES,
    facetas,
  }
}

// T-0413 · REQ-04-17, REQ-04-24: o produto e os relacionados da página de produto.
// `_base/produtos.json` traz o 4360 em estoque (para a listagem e o carrinho) e, ao lado, a
// fixture de prova `4360-sem-estoque`. A página de produto do 4360 é a do protótipo sem estoque
// (`produto-4360-sem-estoque.html`, CA-04-08): por isso o detalhe prefere a variante
// `<id>-sem-estoque` quando ela existe, devolvida com o id "de verdade" (o Avise-me e o carrinho
// usam esse id).
const SUFIXO_SEM_ESTOQUE = '-sem-estoque'

export function encontrarProduto<T extends { readonly id: string }>(
  produtos: readonly T[],
  id: string,
): T | undefined {
  const semEstoque = produtos.find((produto) => produto.id === `${id}${SUFIXO_SEM_ESTOQUE}`)
  if (semEstoque) return { ...semEstoque, id }
  return produtos.find((produto) => produto.id === id)
}

const MAXIMO_DE_RELACIONADOS = 4

/** Até 4 do mesmo departamento e aro, na ordem da base; se faltar, completa com o departamento e,
 *  se o departamento inteiro não chega a 4 (pick-ups e SUVs no mock tem 3), com os demais — a
 *  seção do protótipo sempre tem 4 cards. Nunca o próprio produto nem as fixtures de prova. */
export function montarRelacionados<T extends ProdutoBase>(
  produtos: readonly T[],
  id: string,
): T[] | undefined {
  const produto = encontrarProduto(produtos, id)
  if (!produto) return undefined

  const candidatos = produtos.filter(
    (outro) => ehProdutoDeVerdade(outro) && outro.id !== produto.id,
  )
  const doDepartamento = candidatos.filter(
    (outro) => outro.departamento.slug === produto.departamento.slug,
  )
  const mesmoAro = doDepartamento.filter((outro) => outro.medida.aro === produto.medida.aro)
  const resto = doDepartamento.filter((outro) => outro.medida.aro !== produto.medida.aro)
  const outros = candidatos.filter((outro) => outro.departamento.slug !== produto.departamento.slug)

  return [...mesmoAro, ...resto, ...outros].slice(0, MAXIMO_DE_RELACIONADOS)
}

// T-0809 · REQ-08-17 (docs/api/endpoints/catalogo.md, "GET /produtos/comparar"): de 2 a 4 códigos,
// na ordem pedida; código inexistente é omitido. Fora de 2 a 4, `undefined` (a rota responde 422).
// Mesma busca de `/produtos/{id}` (`encontrarProduto`): o 4360 sai como na página de produto, sem
// estoque.
export const MINIMO_DE_CODIGOS_PARA_COMPARAR = 2
export const MAXIMO_DE_CODIGOS_PARA_COMPARAR = 4

export function lerCodigosParaComparar(valor: unknown): string[] {
  const texto = Array.isArray(valor) ? valor.join(',') : typeof valor === 'string' ? valor : ''
  return [
    ...new Set(
      texto
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  ]
}

export function montarComparacao<T extends { readonly id: string }>(
  produtos: readonly T[],
  ids: readonly string[],
): T[] | undefined {
  if (
    ids.length < MINIMO_DE_CODIGOS_PARA_COMPARAR ||
    ids.length > MAXIMO_DE_CODIGOS_PARA_COMPARAR
  ) {
    return undefined
  }
  return ids.flatMap((id) => {
    const produto = encontrarProduto(produtos, id)
    return produto ? [produto] : []
  })
}
