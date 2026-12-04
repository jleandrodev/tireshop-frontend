import type { CampoInvalido } from '#layers/shared'
import type { AtualizacaoDePerfil, Cadastro, Credenciais, TrocaDeSenha } from './cliente'
import { cpfValido, somenteDigitos } from './cpf'
import { UFS, type DadosDoEndereco } from './endereco'

// T-1439..T-1442 · REQ-14-09, REQ-14-12: o que o frontend confere antes de chamar a API (a API
// confere de novo). Cada função devolve os campos recusados, com a frase pronta para a tela.
export const SENHA_MINIMA = 8
export const MENSAGEM_SENHA_FRACA = 'A senha precisa de 8 caracteres, com letras e números.'
const MENSAGEM_EMAIL = 'Digite um e-mail válido, como nome@exemplo.com.br.'
const MENSAGEM_TELEFONE = 'Digite o telefone com DDD: 10 ou 11 números.'
const MENSAGEM_NOME = 'Digite o nome completo.'

const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function emailValido(email: string): boolean {
  return FORMATO_EMAIL.test(email.trim())
}

function telefoneValido(telefone: string): boolean {
  return [10, 11].includes(somenteDigitos(telefone).length)
}

function nomeCompleto(nome: string): boolean {
  return nome.trim().split(/\s+/).length >= 2
}

export function senhaForte(senha: string): boolean {
  return senha.length >= SENHA_MINIMA && /\p{L}/u.test(senha) && /\d/.test(senha)
}

type Regra = readonly [campo: string, valido: boolean, mensagem: string]

function recusados(regras: readonly Regra[]): CampoInvalido[] {
  return regras.filter(([, valido]) => !valido).map(([campo, , mensagem]) => ({ campo, mensagem }))
}

export function validarEmail(email: string): CampoInvalido[] {
  return recusados([['email', emailValido(email), MENSAGEM_EMAIL]])
}

export function validarCredenciais(dados: Credenciais): CampoInvalido[] {
  return recusados([
    ['email', emailValido(dados.email), MENSAGEM_EMAIL],
    ['senha', dados.senha.length > 0, 'Digite a senha.'],
  ])
}

export function validarCadastro(dados: Cadastro): CampoInvalido[] {
  return recusados([
    ['nome', nomeCompleto(dados.nome), MENSAGEM_NOME],
    ['email', emailValido(dados.email), MENSAGEM_EMAIL],
    ['cpf', cpfValido(dados.cpf), 'Confira o CPF: os números não fecham.'],
    ['telefone', telefoneValido(dados.telefone), MENSAGEM_TELEFONE],
    ['senha', senhaForte(dados.senha), MENSAGEM_SENHA_FRACA],
  ])
}

export function validarPerfil(dados: AtualizacaoDePerfil): CampoInvalido[] {
  return recusados([
    ['nome', nomeCompleto(dados.nome), MENSAGEM_NOME],
    ['email', emailValido(dados.email), MENSAGEM_EMAIL],
    ['telefone', telefoneValido(dados.telefone), MENSAGEM_TELEFONE],
  ])
}

export function validarTrocaDeSenha(
  dados: TrocaDeSenha & { readonly confirmacao: string },
): CampoInvalido[] {
  return recusados([
    ['senhaAtual', dados.senhaAtual.length > 0, 'Digite a senha atual.'],
    ['novaSenha', senhaForte(dados.novaSenha), MENSAGEM_SENHA_FRACA],
    [
      'confirmacao',
      dados.confirmacao === dados.novaSenha,
      'A confirmação não é igual à nova senha.',
    ],
  ])
}

export function validarEndereco(dados: DadosDoEndereco): CampoInvalido[] {
  const preenchido = (texto: string) => texto.trim().length > 0
  return recusados([
    ['apelido', preenchido(dados.apelido), 'Dê um nome ao endereço, como Casa ou Trabalho.'],
    ['destinatario', preenchido(dados.destinatario), 'Diga quem recebe.'],
    ['cep', somenteDigitos(dados.cep).length === 8, 'Digite o CEP completo, com 8 números.'],
    ['logradouro', preenchido(dados.logradouro), 'Digite a rua ou avenida.'],
    ['numero', preenchido(dados.numero), 'Digite o número (ou "s/n").'],
    ['bairro', preenchido(dados.bairro), 'Digite o bairro.'],
    ['cidade', preenchido(dados.cidade), 'Digite a cidade.'],
    ['uf', (UFS as readonly string[]).includes(dados.uf), 'Escolha o estado.'],
  ])
}
