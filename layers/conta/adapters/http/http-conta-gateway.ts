import { falha, ok, type ClienteHttp, type ErroDoKernel, type Result } from '#layers/shared'
import type { EnderecoDaConta } from '../../domain/endereco'
import type { ContaGateway } from '../../domain/portas'
import { paraPedido, paraPedidos } from './conta.mapper'
import {
  ConfirmacaoDaContaSchema,
  ListaDeEnderecosSchema,
  ListaDePedidosSchema,
  PedidoSchema,
  PerfilSchema,
  SessaoSchema,
  type ListaDeEnderecosDTO,
} from './conta.schema'

// T-1439..T-1442 · REQ-14-09..REQ-14-12 (ADR 0003, ADR 0015): a porta de saída HTTP da conta. A
// sessão viaja no cookie HttpOnly, que o `ClienteHttp` já envia; nada é guardado aqui.
type Chamada<T> = Promise<Result<T, ErroDoKernel>>

async function converter<D, T>(
  chamada: Chamada<D>,
  mapear: (dto: D) => Result<T, ErroDoKernel>,
): Chamada<T> {
  const resultado = await chamada
  return resultado.ok ? mapear(resultado.valor) : falha(resultado.erro)
}

export function criarHttpContaGateway(clienteHttp: ClienteHttp): ContaGateway {
  const sessao = { schema: SessaoSchema }
  const enderecos = (chamada: Chamada<ListaDeEnderecosDTO>) =>
    converter(chamada, (dto) => ok<readonly EnderecoDaConta[]>(dto.itens))
  const caminhoDoEndereco = (id: string) => `/conta/enderecos/${encodeURIComponent(id)}`

  return {
    obterSessao: () => clienteHttp.obter('/conta/sessao', sessao),
    entrar: (credenciais) => clienteHttp.enviar('POST', '/conta/sessao', credenciais, sessao),
    sair: () => clienteHttp.enviar('DELETE', '/conta/sessao', undefined, sessao),
    cadastrar: (cadastro) => clienteHttp.enviar('POST', '/conta/cadastro', cadastro, sessao),
    recuperarSenha: (email) =>
      clienteHttp.enviar(
        'POST',
        '/conta/recuperar-senha',
        { email },
        { schema: ConfirmacaoDaContaSchema },
      ),
    obterPerfil: () => clienteHttp.obter('/conta/perfil', { schema: PerfilSchema }),
    salvarPerfil: (dados) =>
      clienteHttp.enviar('PUT', '/conta/perfil', dados, { schema: PerfilSchema }),
    trocarSenha: (dados) =>
      clienteHttp.enviar('PUT', '/conta/senha', dados, { schema: ConfirmacaoDaContaSchema }),
    listarPedidos: () =>
      converter(clienteHttp.obter('/conta/pedidos', { schema: ListaDePedidosSchema }), paraPedidos),
    obterPedido: (numero) =>
      converter(
        clienteHttp.obter(`/conta/pedidos/${encodeURIComponent(numero)}`, { schema: PedidoSchema }),
        paraPedido,
      ),
    listarEnderecos: () =>
      enderecos(clienteHttp.obter('/conta/enderecos', { schema: ListaDeEnderecosSchema })),
    criarEndereco: (dados) =>
      enderecos(
        clienteHttp.enviar('POST', '/conta/enderecos', dados, { schema: ListaDeEnderecosSchema }),
      ),
    alterarEndereco: (id, dados) =>
      enderecos(
        clienteHttp.enviar('PUT', caminhoDoEndereco(id), dados, { schema: ListaDeEnderecosSchema }),
      ),
    removerEndereco: (id) =>
      enderecos(
        clienteHttp.enviar('DELETE', caminhoDoEndereco(id), undefined, {
          schema: ListaDeEnderecosSchema,
        }),
      ),
  }
}
