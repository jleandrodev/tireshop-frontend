import { erroDeValidacao, falha, type CampoInvalido, type Result } from '#layers/shared'
import type { AtualizacaoDePerfil, Confirmacao, Perfil, TrocaDeSenha } from '../domain/cliente'
import { somenteDigitos } from '../domain/cpf'
import type { DadosDoEndereco, EnderecoDaConta } from '../domain/endereco'
import { validarEndereco, validarPerfil, validarTrocaDeSenha } from '../domain/formularios'
import type { ContaGateway, ErroDaConta } from '../domain/portas'

// T-1442 · REQ-14-12: dados pessoais, senha e endereços da conta.
type Resposta<T> = Promise<Result<T, ErroDaConta>>

async function conferir<T>(campos: CampoInvalido[], chamar: () => Resposta<T>): Resposta<T> {
  return campos.length > 0 ? falha(erroDeValidacao(campos)) : chamar()
}

export function obterPerfil(gateway: ContaGateway): Resposta<Perfil> {
  return gateway.obterPerfil()
}

export function salvarPerfil(gateway: ContaGateway, dados: AtualizacaoDePerfil): Resposta<Perfil> {
  return conferir(validarPerfil(dados), () =>
    gateway.salvarPerfil({
      nome: dados.nome.trim(),
      email: dados.email.trim().toLowerCase(),
      telefone: somenteDigitos(dados.telefone),
    }),
  )
}

export function trocarSenha(
  gateway: ContaGateway,
  dados: TrocaDeSenha & { readonly confirmacao: string },
): Resposta<Confirmacao> {
  return conferir(validarTrocaDeSenha(dados), () =>
    gateway.trocarSenha({ senhaAtual: dados.senhaAtual, novaSenha: dados.novaSenha }),
  )
}

export function listarEnderecos(gateway: ContaGateway): Resposta<readonly EnderecoDaConta[]> {
  return gateway.listarEnderecos()
}

/** Sem `id` cria; com `id` altera. */
export function salvarEndereco(
  gateway: ContaGateway,
  dados: DadosDoEndereco,
  id?: string,
): Resposta<readonly EnderecoDaConta[]> {
  return conferir(validarEndereco(dados), () => {
    const limpo = {
      ...dados,
      cep: somenteDigitos(dados.cep),
      complemento: dados.complemento?.trim() || null,
    }
    return id ? gateway.alterarEndereco(id, limpo) : gateway.criarEndereco(limpo)
  })
}

export function removerEndereco(
  gateway: ContaGateway,
  id: string,
): Resposta<readonly EnderecoDaConta[]> {
  return gateway.removerEndereco(id)
}
