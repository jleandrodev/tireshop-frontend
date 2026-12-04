<script setup lang="ts">
import { resolverRota, rotas } from '~~/layers/shared'
import { useBuscaPneu } from '~~/layers/catalogo'
import { useCarrinho } from '~~/layers/carrinho'
import { primeiroNome, useSessao } from '~~/layers/conta'
import { useResumoDaLoja } from '~~/layers/avaliacoes'
import { useLojasDoSite, type LojaResumo } from '~~/layers/lojas'
import type { LojaDoMenu } from '~~/layers/conteudo'

// T-0205..T-0218 · REQ-02-02 (RNF-01, RNF-02): a moldura do site, nesta ordem — link "Pular para
// o conteúdo", cabeçalho, main#conteudo, lugar da faixa de avaliações, rodapé, botão do
// WhatsApp, aviso de cookies e lugar do minicart. "faixa" (avaliações) e "minicart" (carrinho)
// ficam vazios até os módulos 07 e 06. O botão do WhatsApp é montado dentro de `SiteRodape` (não
// aqui) — ver Decisões da T-0211 em specs/02-conteudo-navegacao/tasks.md: um `useNavegacao()` a
// mais neste nível quebrava "uma única chamada à porta" (o pai termina a própria busca antes dos
// filhos começarem a deles, fora da janela em que o Nuxt reaproveita a mesma promessa).
// `AvisoCookies` não busca nada (só localStorage) — sem esse risco, entra aqui direto.
// `FormularioNewsletter` (T-0218) não busca nada ao montar (só envia, sob ação do usuário) — vai
// no lugar "newsletter" de `SiteRodape`, passado por aqui, sem o mesmo risco do WhatsApp.
// T-0511 · REQ-05-11: `SiteCabecalho` (Conteúdo) não importa Catálogo — é aqui, no layout, que o
// `buscar` dele se liga a `useBuscaPneu().buscarPorTexto` (Catálogo). `mensagemDeErroDaBusca`
// nasce e some neste nível: `buscarPorTexto` devolve a mensagem na falha (já pronta, T-0502) e
// `undefined` quando navega.
// T-0512 · REQ-05-08, REQ-05-09: o layout é quem sempre monta primeiro (a chave fixa
// `useAsyncData('busca-medidas', …)` reaproveita a config de quem chama primeiro — achado
// testando de verdade: a página de categoria não conseguiria travar o Suspense sozinha depois).
// Por isso a decisão de `lazy` mora aqui, por rota: a página de categoria precisa das opções já
// resolvidas no HTML do servidor (pra pré-selecionar a medida/aro de verdade); o resto do site
// continua sem travar o Suspense por um widget do cabeçalho.
const eCategoria = resolverRota(useRoute().path).tipo === 'categoria'
const { buscarPorTexto } = useBuscaPneu({ lazy: !eCategoria })
const mensagemDeErroDaBusca = ref<string>()

function aoBuscar(texto: string): void {
  mensagemDeErroDaBusca.value = buscarPorTexto(texto)
}

// T-1439 · REQ-14-09 (ADR 0015): o cabeçalho reflete quem está na conta. A pergunta é feita no
// navegador, depois de montar, para o HTML das páginas com cache ser sempre o de visitante (nas
// rotas da conta, o middleware já a respondeu no servidor).
const conta = useSessao()
const nomeNoCabecalho = computed(() =>
  conta.cliente.value ? primeiroNome(conta.cliente.value.nome) : undefined,
)
onMounted(() => {
  if (!conta.sessao.value) void conta.carregar()
})
const route = useRoute()
const router = useRouter()
async function sairDaConta(): Promise<void> {
  const resultado = await conta.sair()
  if (resultado.ok && route.path.startsWith(rotas.minhaConta())) await router.push(rotas.entrar())
}

// T-0611 · REQ-06-11, REQ-06-12, REQ-06-14, REQ-06-15: o carrinho entra só neste layout (o layout
// `loja` não importa o contexto Carrinho). A contagem e o minicart vêm de `useCarrinho`, que lê
// o carrinho no navegador, ao montar: o HTML do servidor sai sem número e sem chamar /carrinho.
// "Buscar pela medida" fecha o minicart e leva o foco ao campo Largura do filtro da página ou,
// sem filtro, à busca do cabeçalho. O foco vai depois do `close` do diálogo, que devolve o foco a
// quem abriu (evento assíncrono): por isso o `setTimeout`.
const carrinho = useCarrinho()

function buscarPelaMedida(): void {
  carrinho.fechar()
  setTimeout(() => {
    const alvo = document.getElementById('m-largura') ?? document.getElementById('busca-por-medida')
    alvo?.focus()
  }, 0)
}

// T-1215 · REQ-12-27: o mega menu "Lojas Físicas" com os dados de `GET /lojas`. Conteúdo não
// importa Lojas (docs/domain/context-map.md): a conversão de `LojaResumo` para `LojaDoMenu` mora
// aqui. A busca é a mesma do hub e do Sobre nós (`useLojasDoSite`, chave `lojas`): a página que
// também mostra lojas reaproveita, não pede de novo. Sem os dados (falha ou lista vazia), o item
// continua um link simples para o hub (`MegaMenuLojas`).
function paraOMenu(loja: LojaResumo): LojaDoMenu {
  return {
    slug: loja.slug,
    cidade: loja.cidade,
    uf: loja.uf,
    endereco: loja.endereco.logradouro,
    foto: loja.foto,
  }
}

const { lojas } = useLojasDoSite()
const lojasDoMenu = computed(() => lojas.value.map(paraOMenu))

// T-1434: a nota do selo "Loja confiável" do rodapé. Mesma busca da faixa de avaliações (chave
// fixa, só no navegador): não segura a página nem pede duas vezes.
const { resumo: resumoDaLoja } = useResumoDaLoja()
const notaDaLoja = computed(() => resumoDaLoja.value?.nota?.formatada)
</script>

<template>
  <a href="#conteudo" class="ts-skip">Pular para o conteúdo</a>
  <SiteCabecalho
    :quantidade-no-carrinho="carrinho.quantidade.value"
    :lojas="lojasDoMenu"
    :mensagem-de-erro-da-busca="mensagemDeErroDaBusca"
    :primeiro-nome-do-cliente="nomeNoCabecalho"
    @sair="sairDaConta"
    @buscar="aoBuscar"
    @abrir-carrinho="carrinho.abrir()"
  />
  <main id="conteudo" tabindex="-1">
    <slot />
  </main>
  <slot name="faixa" />
  <SiteRodape :nota="notaDaLoja">
    <template #newsletter>
      <FormularioNewsletter />
    </template>
  </SiteRodape>
  <AvisoCookies />
  <Minicart
    :aberto="carrinho.aberto.value"
    :carrinho="carrinho.carrinho.value"
    :estado="carrinho.estado.value"
    :aviso="carrinho.aviso.value"
    :erro="carrinho.erro.value"
    :atualizando="carrinho.atualizando.value"
    @fechar="carrinho.fechar()"
    @alterar="carrinho.alterar"
    @remover="carrinho.remover"
    @buscar-pela-medida="buscarPelaMedida"
    @tentar="carrinho.carregar()"
  />
</template>
