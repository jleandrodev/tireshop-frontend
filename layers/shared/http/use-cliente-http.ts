import { getRequestHeader, getRequestURL, type H3Event } from 'h3'
import { inject, type InjectionKey } from 'vue'
import type { ClienteHttp, ConfiguracaoClienteHttp } from './cliente-http'

// T-0118 · REQ-01-19 (RNF-05, ADR 0002): a única forma de obter o `ClienteHttp` dentro de
// componente/composable. Quem cria a instância é `app/plugins/01.http.ts` — um ClienteHttp
// por app Vue, que no servidor é um por requisição (Nuxt cria uma instância por SSR).
export const SIMBOLO_CLIENTE_HTTP: InjectionKey<ClienteHttp> = Symbol('clienteHttp')

export function useClienteHttp(): ClienteHttp {
  const cliente = inject(SIMBOLO_CLIENTE_HTTP)
  if (!cliente) {
    throw new Error('useClienteHttp: nenhum ClienteHttp foi fornecido (ver app/plugins/01.http.ts)')
  }
  return cliente
}

// T-0205/T-1437: uma `apiBase` relativa ("/api/mock") só funciona com `fetch` no navegador, que
// resolve contra a própria origem. No servidor (SSR), ela é atendida por dentro do Nitro
// (`event.fetch`, que leva os cabeçalhos da requisição, o cookie inclusive): prefixar a origem
// pedida quebrava quando ela não é alcançável de dentro do contêiner (porta publicada diferente,
// proxy na frente), e a Home respondia 500. Uma `apiBase` absoluta (a API de verdade) usa o
// `fetch` recebido, sem mudança. Sem `event.fetch` (fora do Nitro), vale o prefixo da origem.
type EventoComFetch = H3Event & {
  fetch?: (caminho: string, opcoes?: RequestInit) => Promise<Response>
}

function destinoDasChamadas(
  apiBase: string,
  fetchRecebido: typeof fetch,
  evento?: EventoComFetch,
): Pick<ConfiguracaoClienteHttp, 'apiBase' | 'fetch'> {
  if (!evento || !apiBase.startsWith('/')) return { apiBase, fetch: fetchRecebido }
  const interno = evento.fetch
  if (!interno)
    return { apiBase: `${getRequestURL(evento).origin}${apiBase}`, fetch: fetchRecebido }
  return {
    apiBase,
    // Os cabeçalhos vão como objeto simples: o Nitro os junta aos da requisição por espalhamento,
    // e um `Headers` se perderia nele.
    fetch: (caminho, opcoes) =>
      interno(String(caminho), {
        ...opcoes,
        headers: Object.fromEntries(new Headers(opcoes?.headers)),
      }),
  }
}

/** Extraído do plugin pra testar sem precisar simular SSR de verdade (o ambiente de teste do
 *  Nuxt usado aqui é client-only: `useRequestEvent()` nunca devolve um evento de verdade nele). */
export function montarConfiguracaoDoClienteHttp(opcoes: {
  apiBase: string
  tempoLimiteMs?: number
  evento?: H3Event
  fetch: typeof fetch
}): ConfiguracaoClienteHttp {
  const cookie = opcoes.evento ? getRequestHeader(opcoes.evento, 'cookie') : undefined
  return {
    ...destinoDasChamadas(opcoes.apiBase, opcoes.fetch, opcoes.evento),
    tempoLimiteMs: opcoes.tempoLimiteMs,
    cabecalhos: cookie ? { cookie } : undefined,
  }
}
