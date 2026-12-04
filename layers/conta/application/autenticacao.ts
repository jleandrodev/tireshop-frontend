import { erroDeValidacao, falha, type CampoInvalido, type Result } from '#layers/shared'
import type { Cadastro, Confirmacao, Credenciais, Sessao } from '../domain/cliente'
import { somenteDigitos } from '../domain/cpf'
import { validarCadastro, validarCredenciais, validarEmail } from '../domain/formularios'
import type { ContaGateway, ErroDaConta } from '../domain/portas'

// T-1439 · REQ-14-09 (docs/domain/conta.md): entrar, sair, criar conta e recuperar a senha. O que
// o formulário já sabe que está errado nunca sai do navegador.
async function conferir<T>(
  campos: CampoInvalido[],
  chamar: () => Promise<Result<T, ErroDaConta>>,
): Promise<Result<T, ErroDaConta>> {
  return campos.length > 0 ? falha(erroDeValidacao(campos)) : chamar()
}

export function obterSessao(gateway: ContaGateway): Promise<Result<Sessao, ErroDaConta>> {
  return gateway.obterSessao()
}

export function entrar(
  gateway: ContaGateway,
  dados: Credenciais,
): Promise<Result<Sessao, ErroDaConta>> {
  const credenciais = { email: dados.email.trim().toLowerCase(), senha: dados.senha }
  return conferir(validarCredenciais(credenciais), () => gateway.entrar(credenciais))
}

export function sair(gateway: ContaGateway): Promise<Result<Sessao, ErroDaConta>> {
  return gateway.sair()
}

export function cadastrar(
  gateway: ContaGateway,
  dados: Cadastro,
): Promise<Result<Sessao, ErroDaConta>> {
  return conferir(validarCadastro(dados), () =>
    gateway.cadastrar({
      nome: dados.nome.trim(),
      email: dados.email.trim().toLowerCase(),
      cpf: somenteDigitos(dados.cpf),
      telefone: somenteDigitos(dados.telefone),
      senha: dados.senha,
    }),
  )
}

export function recuperarSenha(
  gateway: ContaGateway,
  email: string,
): Promise<Result<Confirmacao, ErroDaConta>> {
  return conferir(validarEmail(email), () => gateway.recuperarSenha(email.trim().toLowerCase()))
}
