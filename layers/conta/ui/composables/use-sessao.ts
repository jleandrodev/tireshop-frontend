import { computed } from 'vue'
import type { Result } from '#layers/shared'
import { cadastrar, entrar, obterSessao, sair } from '../../application/autenticacao'
import type { Cadastro, Credenciais, Sessao } from '../../domain/cliente'
import type { ErroDaConta } from '../../domain/portas'
import { useContaGateway } from './use-conta'

// T-1439 · REQ-14-09 (ADR 0007, ADR 0015): quem está na conta. O estado nasce vazio
// (`null` = ainda não se sabe) e vive no `useState`, um por requisição no servidor: só as rotas da
// conta (sem cache) o preenchem no SSR; nas demais, o navegador pergunta depois de montar, e o HTML
// que a CDN guarda é sempre o de visitante. Nada vai para o armazenamento do navegador.
const CHAVE = 'conta:sessao'
export const PREFIXO_DOS_DADOS_DA_CONTA = 'conta:'

export function useSessao() {
  const gateway = useContaGateway()
  const sessao = useState<Sessao | null>(CHAVE, () => null)

  function guardar(resultado: Result<Sessao, ErroDaConta>): Result<Sessao, ErroDaConta> {
    if (resultado.ok) sessao.value = resultado.valor
    return resultado
  }

  /** Ao trocar de pessoa, nada do que foi lido para a anterior pode ficar na memória. */
  function esquecerDados(): void {
    clearNuxtData((chave) => chave.startsWith(PREFIXO_DOS_DADOS_DA_CONTA))
  }

  async function trocar(
    chamada: Promise<Result<Sessao, ErroDaConta>>,
  ): Promise<Result<Sessao, ErroDaConta>> {
    const resultado = await chamada
    if (resultado.ok) esquecerDados()
    return guardar(resultado)
  }

  return {
    sessao: computed(() => sessao.value),
    cliente: computed(() => sessao.value?.cliente ?? null),
    carregar: async () => guardar(await obterSessao(gateway)),
    entrar: (credenciais: Credenciais) => trocar(entrar(gateway, credenciais)),
    cadastrar: (cadastro: Cadastro) => trocar(cadastrar(gateway, cadastro)),
    sair: () => trocar(sair(gateway)),
    /** A API recusou a sessão no meio do caminho (401): a tela volta a ser de visitante. */
    expirar: () => {
      sessao.value = null
      esquecerDados()
    },
  }
}
