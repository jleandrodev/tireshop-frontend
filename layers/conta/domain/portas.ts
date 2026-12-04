import type { ErroDoKernel, Result } from '#layers/shared'
import type {
  AtualizacaoDePerfil,
  Cadastro,
  Confirmacao,
  Credenciais,
  Perfil,
  Sessao,
  TrocaDeSenha,
} from './cliente'
import type { DadosDoEndereco, EnderecoDaConta } from './endereco'
import type { Pedido, PedidoResumo } from './pedido'

// T-1439 · REQ-14-09 (docs/domain/conta.md, ADR 0015): a porta de saída da conta. A sessão é do
// backend (cookie HttpOnly): nenhum método recebe token.
export type ErroDaConta = ErroDoKernel

type Resposta<T> = Promise<Result<T, ErroDaConta>>

export type ContaGateway = {
  obterSessao: () => Resposta<Sessao>
  entrar: (credenciais: Credenciais) => Resposta<Sessao>
  sair: () => Resposta<Sessao>
  cadastrar: (cadastro: Cadastro) => Resposta<Sessao>
  recuperarSenha: (email: string) => Resposta<Confirmacao>
  obterPerfil: () => Resposta<Perfil>
  salvarPerfil: (dados: AtualizacaoDePerfil) => Resposta<Perfil>
  trocarSenha: (dados: TrocaDeSenha) => Resposta<Confirmacao>
  listarPedidos: () => Resposta<readonly PedidoResumo[]>
  obterPedido: (numero: string) => Resposta<Pedido>
  listarEnderecos: () => Resposta<readonly EnderecoDaConta[]>
  criarEndereco: (dados: DadosDoEndereco) => Resposta<readonly EnderecoDaConta[]>
  alterarEndereco: (id: string, dados: DadosDoEndereco) => Resposta<readonly EnderecoDaConta[]>
  removerEndereco: (id: string) => Resposta<readonly EnderecoDaConta[]>
}
