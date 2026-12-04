// T-1439 · REQ-14-09, REQ-14-11 (docs/domain/conta.md): quem está na conta. Objetos simples de
// propósito: atravessam o payload do SSR sem redutor próprio.
export type Cliente = { readonly nome: string; readonly email: string }

export type Credenciais = { readonly email: string; readonly senha: string }

export type Sessao = { readonly cliente: Cliente | null }

export type Perfil = {
  readonly nome: string
  readonly email: string
  /** Já vem mascarado da API; o frontend nunca recebe o CPF inteiro. */
  readonly cpfMascarado: string
  readonly telefone: string
}

export type Cadastro = {
  readonly nome: string
  readonly email: string
  readonly cpf: string
  readonly telefone: string
  readonly senha: string
}

export type AtualizacaoDePerfil = Pick<Perfil, 'nome' | 'email' | 'telefone'>

export type TrocaDeSenha = { readonly senhaAtual: string; readonly novaSenha: string }

export type Confirmacao = { readonly mensagem: string }

export function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? ''
}

/** "Ana Souza Lima" → "AL": a primeira letra do primeiro e do último nome. */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  const escolhidas = partes.length > 1 ? [partes[0]!, partes.at(-1)!] : partes
  return escolhidas.map((parte) => parte.charAt(0).toLocaleUpperCase('pt-BR')).join('')
}
