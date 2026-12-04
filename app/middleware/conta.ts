import { rotas } from '~~/layers/shared'
import { useSessao } from '~~/layers/conta'

// T-1439 · REQ-14-09 (ADR 0015): página da conta pede sessão. No servidor a pergunta vai à API com
// o cookie do visitante; na hidratação, vale a resposta que o servidor já trouxe. Se a API não
// responder, a página entra e mostra o estado de erro dela — não manda quem está logado ao login.
export default defineNuxtRouteMiddleware(async (para) => {
  const nuxtApp = useNuxtApp()
  const { sessao, carregar } = useSessao()
  if (!(nuxtApp.isHydrating && sessao.value)) {
    const resultado = await carregar()
    if (!resultado.ok) return
  }
  if (!sessao.value?.cliente) {
    return navigateTo(rotas.entrar({ voltar: para.fullPath }), { redirectCode: 302 })
  }
})
