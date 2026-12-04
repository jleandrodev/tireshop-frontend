import { rotas, useMetadados, useOrigemDoSite } from '~~/layers/shared'
import { useSessao, type ErroDaConta } from '~~/layers/conta'

// T-1439 · REQ-14-09 (ADR 0011, ADR 0015): o que toda página de conta tem em comum — fora do
// índice, e a volta ao login quando a API diz que a sessão acabou (401).
export function useCabecaPrivada(titulo: string, caminho: string): void {
  const origem = useOrigemDoSite()
  useMetadados(() => ({
    titulo: `${titulo} | TireShop`,
    descricao: `${titulo} na TireShop.`,
    canonica: `${origem}${caminho}`,
    robots: 'noindex, nofollow',
    jsonLd: [],
  }))
}

export function useSessaoExpirada(erro: () => ErroDaConta | null | undefined): void {
  const { expirar } = useSessao()
  const route = useRoute()
  const router = useRouter()
  watch(
    erro,
    (atual) => {
      if (atual?.tipo !== 'NaoAutorizado' || !import.meta.client) return
      expirar()
      void router.replace(rotas.entrar({ voltar: route.fullPath }))
    },
    { immediate: true },
  )
}
