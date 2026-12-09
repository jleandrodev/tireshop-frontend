import { computed, inject, onMounted, ref, watch, type ComputedRef } from 'vue'
import type { Candidatos, OpcoesDoSeletor } from '../../application/listar-candidatos'
import {
  AVISO_DE_MEDIDAS_DIFERENTES,
  linhasIguais,
  medidasDiferentes,
  melhorPorLinha,
} from '../../domain/analise-da-comparacao'
import { Comparacao } from '../../domain/comparacao'
import type { FiltroDoSeletor } from '../../domain/criterio-de-listagem'
import type { PartesDaMedida } from '../../domain/partes-da-medida'
import type { OpcaoDeFaceta } from '../../domain/faceta'
import {
  linhasDaComparacao,
  type ChaveDaLinha,
  type LinhaDaComparacao,
} from '../../domain/linhas-da-comparacao'
import type { ErroDaComparacao, ErroDeCatalogo } from '../../domain/portas'
import type { Produto } from '../../domain/produto'
import type { ProdutoResumo } from '../../domain/produto-resumo'
import { resumoDaComparacao, type ResumoDaComparacao } from '../../domain/resumo-da-comparacao'
import { useSelecaoComparacao } from '../stores/selecao-comparacao'
import { SIMBOLO_COMPARACAO_STORE, useCatalogo } from './use-catalogo'

// T-0810 · REQ-08-02, REQ-08-04, REQ-08-05, REQ-08-14, REQ-08-17 (ADR 0007, ADR 0010): mantém em
// sincronia a escolha (store Pinia, só os códigos), a URL (`?p=`), a sessão do navegador e a
// tabela. Regras de entrada:
// - Com `?p` na URL, ela vence; sem `?p`, vale a sessão — lida só depois de montar, no navegador
//   (o HTML do servidor sai sem ela, e a hidratação não diverge).
// - Na hidratação, a escolha já chega pelo payload do Pinia (corrigida no servidor); numa
//   navegação no próprio navegador, é relida da URL.
// - Toda mudança grava a sessão e corrige a URL com `router.replace`.
// Os produtos ficam no `data` do `useAsyncData` (payload do Nuxt), nunca na store. A chave é fixa
// e a busca se refaz quando a escolha muda (`watch`): assim a tabela anterior continua na tela,
// esmaecida, até a nova chegar. Com 1 escolhido, busca só esse produto (o nome da etiqueta e a
// medida inicial do seletor). Código que volta em `naoEncontrados` sai da escolha e da URL.
// O seletor ("1. Escolha os pneus") também vive aqui: filtro, lista e opções dos três filtros.

export type EstadoDaTabela = 'carregando' | 'sucesso' | 'vazio' | 'erro'
export type EstadoDaLista = 'carregando' | 'sucesso' | 'vazio' | 'erro'

export type Escolhido = { readonly id: string; readonly nome: string }

type DadosDaComparacao = {
  readonly produtos: readonly Produto[]
  readonly naoEncontrados: readonly string[]
  readonly erro: ErroDaComparacao | null
}

type DadosDaLista = { readonly candidatos: Candidatos | null; readonly erro: ErroDeCatalogo | null }

const SEM_PRODUTOS: DadosDaComparacao = { produtos: [], naoEncontrados: [], erro: null }
const CHAVES_DO_FILTRO = ['largura', 'altura', 'aro', 'marca', 'preco'] as const
const SEM_OPCOES: OpcoesDoSeletor = { largura: [], altura: [], aro: [], marca: [], preco: [] }
const SEM_FILTRO: FiltroDoSeletor = { largura: '', altura: '', aro: '', marca: '', preco: '' }

/** O nome na etiqueta, como no protótipo: sem o "Pneu " do começo. */
function nomeCurto(nome: string): string {
  return nome.replace(/^Pneu\s+/, '')
}

export type Comparar = {
  escolha: ComputedRef<Comparacao>
  escolhidos: ComputedRef<readonly Escolhido[]>
  estaCheia: ComputedRef<boolean>
  alternar: (id: string) => void
  remover: (id: string) => void
  limpar: () => void
  produtos: ComputedRef<readonly Produto[]>
  linhas: ComputedRef<readonly LinhaDaComparacao[]>
  melhores: ComputedRef<ReadonlyMap<ChaveDaLinha, ReadonlySet<string>>>
  iguais: ComputedRef<ReadonlySet<ChaveDaLinha>>
  avisoDeMedidas: ComputedRef<string | undefined>
  resumo: ComputedRef<ResumoDaComparacao>
  estado: ComputedRef<EstadoDaTabela>
  atualizando: ComputedRef<boolean>
  erro: ComputedRef<ErroDaComparacao | null>
  tentarDeNovo: () => Promise<void>
  filtro: ComputedRef<FiltroDoSeletor>
  filtrar: (filtro: FiltroDoSeletor) => void
  candidatos: ComputedRef<readonly ProdutoResumo[]>
  opcoes: ComputedRef<OpcoesDoSeletor>
  estadoDaLista: ComputedRef<EstadoDaLista>
  erroDaLista: ComputedRef<ErroDeCatalogo | null>
  tentarDeNovoDaLista: () => Promise<void>
}

export async function useComparacao(): Promise<Comparar> {
  const route = useRoute()
  const router = useRouter()
  const nuxtApp = useNuxtApp()
  const { compararProdutos, obterProduto, listarCandidatos } = useCatalogo()
  const sessao = inject(SIMBOLO_COMPARACAO_STORE)
  if (!sessao) {
    throw new Error(
      'useComparacao: nenhum ComparacaoStore foi fornecido (ver app/plugins/10.catalogo.ts)',
    )
  }
  const selecao = useSelecaoComparacao()

  function daUrl(): Comparacao | undefined {
    const valor = route.query.p
    const texto = Array.isArray(valor) ? valor[0] : valor
    return typeof texto === 'string' ? Comparacao.deTexto(texto) : undefined
  }

  const daUrlInicial = daUrl()
  if (daUrlInicial && !nuxtApp.isHydrating) selecao.definir(daUrlInicial.ids)

  const escolha = computed(() => Comparacao.de(selecao.ids))

  function sincronizar(): void {
    const ids = escolha.value.ids
    sessao!.gravar(ids)
    const desejado = ids.length > 0 ? ids.join(',') : undefined
    const naUrl = typeof route.query.p === 'string' ? route.query.p : undefined
    if (naUrl === desejado) return
    const query = { ...route.query }
    if (desejado) query.p = desejado
    else delete query.p
    void router.replace({ query })
  }

  function aplicar(nova: Comparacao): void {
    selecao.definir(nova.ids)
    sincronizar()
  }

  // --- A tabela -------------------------------------------------------------------------------
  // Nada de `await` no meio: os ganchos (`watch`, `onMounted`, `useState`) precisam do contexto do
  // componente, que se perde depois do primeiro `await`. As duas buscas começam aqui e são
  // esperadas juntas no fim.
  const comparacao = useAsyncData<DadosDaComparacao>(
    'comparar',
    async () => {
      const ids = escolha.value.ids
      const [unico] = ids
      if (!unico) return SEM_PRODUTOS
      if (ids.length === 1) {
        const resultado = await obterProduto(unico)
        if (resultado.ok) return { ...SEM_PRODUTOS, produtos: [resultado.valor] }
        if (resultado.erro.tipo === 'ProdutoNaoEncontrado') {
          return { ...SEM_PRODUTOS, naoEncontrados: [unico] }
        }
        return SEM_PRODUTOS
      }
      const resultado = await compararProdutos(ids)
      if (resultado.ok) return { ...resultado.valor, erro: null }
      if (resultado.erro.tipo === 'ComparacaoInsuficiente') return SEM_PRODUTOS
      return { ...SEM_PRODUTOS, erro: resultado.erro }
    },
    { watch: [() => escolha.value.paraTexto()] },
  )
  const { data, status, refresh } = comparacao

  function tirarNaoEncontrados(dados: DadosDaComparacao | null | undefined): void {
    if (!dados || dados.naoEncontrados.length === 0) return
    const restantes = selecao.ids.filter((id) => !dados.naoEncontrados.includes(id))
    if (restantes.length === selecao.ids.length) return
    selecao.definir(restantes)
    if (import.meta.client) sincronizar()
  }
  watch(data, tirarNaoEncontrados)

  const produtosBuscados = computed(() => data.value?.produtos ?? [])
  const produtos = computed<readonly Produto[]>(() => {
    const porId = new Map(produtosBuscados.value.map((produto) => [produto.id, produto]))
    return escolha.value.ids.flatMap((id) => {
      const produto = porId.get(id)
      return produto ? [produto] : []
    })
  })
  const linhas = computed(() => linhasDaComparacao(produtos.value))
  const comparando = computed(() => escolha.value.podeComparar() && produtos.value.length >= 2)

  const estado = computed<EstadoDaTabela>(() => {
    if (!escolha.value.podeComparar()) return 'vazio'
    if (data.value?.erro) return 'erro'
    if (produtos.value.length >= 2) return 'sucesso'
    return status.value === 'pending' ? 'carregando' : 'vazio'
  })

  // --- O seletor ------------------------------------------------------------------------------
  // "A medida já vem filtrada pela do primeiro pneu escolhido": enquanto o cliente não mexe nos
  // filtros, Largura, Altura e Aro são os sugeridos — os do primeiro escolhido, fixados na primeira
  // vez que há um (inclusive quando a escolha chega da sessão, depois de montar). `useState` para a
  // sugestão feita no servidor chegar igual ao navegador (sem divergência de hidratação).
  const medidaSugerida = useState<PartesDaMedida | null>('comparar:medida-sugerida', () => null)
  const filtroMexido = ref(false)
  const filtroEscolhido = ref<FiltroDoSeletor>(SEM_FILTRO)
  const filtro = computed<FiltroDoSeletor>(() =>
    filtroMexido.value ? filtroEscolhido.value : { ...SEM_FILTRO, ...medidaSugerida.value },
  )

  function sugerirMedida(): void {
    if (filtroMexido.value || medidaSugerida.value) return
    const medida = produtos.value[0]?.medida
    if (!medida) return
    medidaSugerida.value = {
      largura: String(medida.largura),
      altura: String(medida.altura),
      aro: medida.aro,
    }
  }
  watch(() => produtos.value[0]?.medida.rotulo, sugerirMedida)

  const lista = useAsyncData<DadosDaLista>(
    'comparar-candidatos',
    async () => {
      await comparacao
      sugerirMedida()
      const resultado = await listarCandidatos(filtro.value)
      return resultado.ok
        ? { candidatos: resultado.valor, erro: null }
        : { candidatos: null, erro: resultado.erro }
    },
    { watch: [filtro] },
  )
  const { data: dadosDaLista, refresh: refreshDaLista } = lista

  // O `select` não pode perder o valor escolhido quando a combinação fica sem pneu (a API omite
  // opção com total 0): a opção escolhida que sumiu volta, com o rótulo da última vez que veio.
  const rotulosConhecidos = new Map<string, string>()
  watch(
    dadosDaLista,
    (dados) => {
      for (const chave of CHAVES_DO_FILTRO) {
        for (const opcao of dados?.candidatos?.opcoes[chave] ?? []) {
          rotulosConhecidos.set(`${chave}:${opcao.valor}`, opcao.rotulo)
        }
      }
    },
    { immediate: true },
  )
  const opcoes = computed<OpcoesDoSeletor>(() => {
    const recebidas = dadosDaLista.value?.candidatos?.opcoes ?? SEM_OPCOES
    const completar = (chave: (typeof CHAVES_DO_FILTRO)[number]): readonly OpcaoDeFaceta[] => {
      const lista = recebidas[chave]
      const escolhido = filtro.value[chave]
      if (!escolhido || lista.some((opcao) => opcao.valor === escolhido)) return lista
      const rotulo = rotulosConhecidos.get(`${chave}:${escolhido}`) ?? escolhido
      return [...lista, { valor: escolhido, rotulo, total: 0 }]
    }
    return {
      largura: completar('largura'),
      altura: completar('altura'),
      aro: completar('aro'),
      marca: completar('marca'),
      preco: completar('preco'),
    }
  })

  const candidatos = computed(() => dadosDaLista.value?.candidatos?.itens ?? [])

  const estadoDaLista = computed<EstadoDaLista>(() => {
    if (dadosDaLista.value?.erro) return 'erro'
    if (!dadosDaLista.value?.candidatos) return 'carregando'
    return dadosDaLista.value.candidatos.itens.length === 0 ? 'vazio' : 'sucesso'
  })

  // As etiquetas: o nome vem do produto buscado ou do item da lista; sem nenhum dos dois (ainda
  // carregando), o código.
  const escolhidos = computed<readonly Escolhido[]>(() => {
    const nomes = new Map<string, string>()
    for (const item of candidatos.value) nomes.set(item.id, item.nome)
    for (const produto of produtosBuscados.value) nomes.set(produto.id, produto.nome)
    return escolha.value.ids.map((id) => ({ id, nome: nomeCurto(nomes.get(id) ?? `Código ${id}`) }))
  })

  // --- Entrada pela sessão, depois de montar ------------------------------------------------
  // Só depois da hidratação: enquanto ela dura, o `useAsyncData` responde com o que veio do
  // servidor e não busca de novo — a escolha lida da sessão ficaria sem tabela.
  function entrarPelaSessao(): void {
    if (!daUrl()) {
      const daSessao = Comparacao.de(sessao!.ler())
      if (daSessao.tamanho > 0) selecao.definir(daSessao.ids)
    }
    sincronizar()
  }
  onMounted(() => {
    if (nuxtApp.isHydrating) nuxtApp.hooks.hookOnce('app:suspense:resolve', entrarPelaSessao)
    else entrarPelaSessao()
  })

  await Promise.all([comparacao, lista])
  tirarNaoEncontrados(data.value)

  return {
    escolha,
    escolhidos,
    estaCheia: computed(() => escolha.value.estaCheia()),
    alternar: (id) => {
      if (escolha.value.contem(id)) {
        aplicar(escolha.value.remover(id))
        return
      }
      const resultado = escolha.value.adicionar(id)
      if (resultado.ok) aplicar(resultado.valor)
    },
    remover: (id) => aplicar(escolha.value.remover(id)),
    limpar: () => aplicar(escolha.value.limpar()),
    produtos,
    linhas,
    melhores: computed(() => melhorPorLinha(linhas.value)),
    iguais: computed(() => linhasIguais(linhas.value)),
    avisoDeMedidas: computed(() =>
      comparando.value && medidasDiferentes(linhas.value) ? AVISO_DE_MEDIDAS_DIFERENTES : undefined,
    ),
    resumo: computed(() => resumoDaComparacao(escolha.value.podeComparar() ? produtos.value : [])),
    estado,
    atualizando: computed(() => status.value === 'pending' && estado.value === 'sucesso'),
    erro: computed(() => data.value?.erro ?? null),
    tentarDeNovo: () => refresh(),
    filtro,
    filtrar: (novo) => {
      filtroEscolhido.value = { ...SEM_FILTRO, ...novo }
      filtroMexido.value = true
    },
    candidatos,
    opcoes,
    estadoDaLista,
    erroDaLista: computed(() => dadosDaLista.value?.erro ?? null),
    tentarDeNovoDaLista: () => refreshDaLista(),
  }
}
