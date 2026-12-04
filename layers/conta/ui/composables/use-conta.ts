import { inject, type InjectionKey } from 'vue'
import { recuperarSenha } from '../../application/autenticacao'
import {
  listarEnderecos,
  obterPerfil,
  removerEndereco,
  salvarEndereco,
  salvarPerfil,
  trocarSenha,
} from '../../application/meus-dados'
import { listarPedidos, obterPedido } from '../../application/meus-pedidos'
import type { AtualizacaoDePerfil, TrocaDeSenha } from '../../domain/cliente'
import type { DadosDoEndereco } from '../../domain/endereco'
import type { ContaGateway } from '../../domain/portas'

// T-1439..T-1442 · REQ-14-09..REQ-14-12 (ADR 0002): o `ContaGateway` nasce num lugar só
// (app/plugins/17.conta.ts) e chega aqui por injeção.
export const SIMBOLO_CONTA_GATEWAY: InjectionKey<ContaGateway> = Symbol('contaGateway')

export function useContaGateway(): ContaGateway {
  const gateway = inject(SIMBOLO_CONTA_GATEWAY)
  if (!gateway) {
    throw new Error('useConta: nenhum ContaGateway foi fornecido (ver app/plugins/17.conta.ts)')
  }
  return gateway
}

export function useConta() {
  const gateway = useContaGateway()
  return {
    recuperarSenha: (email: string) => recuperarSenha(gateway, email),
    obterPerfil: () => obterPerfil(gateway),
    salvarPerfil: (dados: AtualizacaoDePerfil) => salvarPerfil(gateway, dados),
    trocarSenha: (dados: TrocaDeSenha & { confirmacao: string }) => trocarSenha(gateway, dados),
    listarPedidos: () => listarPedidos(gateway),
    obterPedido: (numero: string) => obterPedido(gateway, numero),
    listarEnderecos: () => listarEnderecos(gateway),
    salvarEndereco: (dados: DadosDoEndereco, id?: string) => salvarEndereco(gateway, dados, id),
    removerEndereco: (id: string) => removerEndereco(gateway, id),
  }
}
