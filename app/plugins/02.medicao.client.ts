import { watch } from 'vue'
import {
  carregarGtm,
  cliqueDeContato,
  criarMedidorDoDataLayer,
  ehRotaDaConta,
  sanearCaminho,
  SIMBOLO_MEDIDOR,
  useConsentimento,
  type JanelaComDataLayer,
  type Medidor,
} from '~~/layers/shared'

// T-1706/T-1708 · REQ-17-02, REQ-17-03 (ADR 0016): o único lugar que liga a medição. Sem aceite,
// nada vai para o `dataLayer` e o Google Tag Manager não é contatado. Com aceite: o GTM carrega
// (menos nas páginas da conta, quando a visita começa por elas), cada página vira um `page_view`
// com o endereço saneado e os cliques de contato são ouvidos num lugar só.
export default defineNuxtPlugin((nuxtApp) => {
  const janela = window as unknown as JanelaComDataLayer
  const router = useRouter()
  const idDoGtm = String(useRuntimeConfig().public.gtmId ?? '')
  const consentimento = useConsentimento()
  consentimento.ler()

  let camada: ReturnType<typeof criarMedidorDoDataLayer> | undefined
  const aceito = () => consentimento.escolha.value === 'aceito'

  const medidor: Medidor = {
    registrar(evento) {
      if (aceito()) camada?.registrar(evento)
    },
  }
  nuxtApp.vueApp.provide(SIMBOLO_MEDIDOR, medidor)

  function ligarGtm(): void {
    if (!aceito() || ehRotaDaConta(router.currentRoute.value.path)) return
    carregarGtm(idDoGtm, janela, document)
  }

  let ultimaPagina = ''
  function verPagina(): void {
    const caminho = sanearCaminho(router.currentRoute.value.fullPath)
    if (!aceito() || caminho === ultimaPagina) return
    ultimaPagina = caminho
    medidor.registrar({
      nome: 'page_view',
      page_path: caminho,
      page_location: `${window.location.origin}${caminho}`,
      page_title: document.title,
    })
  }

  function aplicarEscolha(): void {
    const escolha = consentimento.escolha.value
    if (escolha === 'aceito') {
      camada ??= criarMedidorDoDataLayer(janela)
      camada.consentir('aceito')
      ligarGtm()
    } else if (escolha === 'recusado') {
      camada?.consentir('recusado')
      ultimaPagina = ''
    }
  }
  aplicarEscolha()
  watch(consentimento.escolha, () => {
    aplicarEscolha()
    verPagina()
  })

  // A página nova só tem título depois de desenhada (`page:finish`); a mudança só de consulta
  // (paginação, filtro) não passa por ele.
  let mudouDePagina = false
  router.afterEach((para, de) => {
    mudouDePagina = para.path !== de.path
    if (!mudouDePagina) setTimeout(verPagina, 0)
  })
  function depoisDeDesenhar(): void {
    setTimeout(() => {
      ligarGtm()
      verPagina()
    }, 0)
  }
  nuxtApp.hook('page:finish', () => {
    if (mudouDePagina) depoisDeDesenhar()
  })
  nuxtApp.hook('app:mounted', depoisDeDesenhar)

  document.addEventListener(
    'click',
    (evento) => {
      const link = (evento.target as Element | null)?.closest?.('a[href]')
      const clique = link ? cliqueDeContato(link.getAttribute('href')!) : null
      if (clique) medidor.registrar(clique)
    },
    { capture: true },
  )
})
