import { caminhoDeVolta } from '~~/layers/shared'
import { useSessao } from '~~/layers/conta'

// T-1439 · REQ-14-09: quem já entrou não vê o login de novo.
export default defineNuxtRouteMiddleware(async (para) => {
  const nuxtApp = useNuxtApp()
  const { sessao, carregar } = useSessao()
  if (!(nuxtApp.isHydrating && sessao.value)) await carregar()
  if (sessao.value?.cliente) {
    return navigateTo(caminhoDeVolta(para.query.voltar), { redirectCode: 302 })
  }
})
