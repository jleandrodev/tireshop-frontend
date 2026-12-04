// T-1439..T-1442 · REQ-14-09..REQ-14-12 (ADR 0003, ADR 0015): a conta no mock — o segundo mock com
// estado, ao lado do carrinho. Contas e sessões em memória (reiniciar o processo zera tudo); a
// sessão é um cookie HttpOnly com um identificador aleatório. A conta de demonstração é fictícia
// (mocks/fixtures/_base/conta.json) e cada sessão dela recebe uma cópia própria: quem testa não
// atrapalha o próximo, e a senha dela não muda.
import { randomUUID } from 'node:crypto'

export const NOME_DO_COOKIE_DA_CONTA = 'ts_conta'
export const CAMINHO_DO_DOCUMENTO = '/demo/documento-de-demonstracao.pdf'

export type EnderecoDoMock = Record<string, unknown> & { id: string; principal: boolean }
export type PedidoDoMock = Record<string, unknown> & { numero: string }

export type BaseDaConta = {
  readonly credenciais: { readonly email: string; readonly senha: string }
  readonly perfil: { nome: string; email: string; cpfMascarado: string; telefone: string }
  readonly pedidos: readonly PedidoDoMock[]
  readonly enderecos: readonly EnderecoDoMock[]
}

export type DadosDaConta = {
  senha: string
  demonstracao: boolean
  perfil: BaseDaConta['perfil']
  pedidos: readonly PedidoDoMock[]
  enderecos: EnderecoDoMock[]
}

const CADASTRADAS = new Map<string, DadosDaConta>()
const SESSOES = new Map<string, DadosDaConta>()

export function contaDaSessao(sessaoId: string | undefined): DadosDaConta | undefined {
  return sessaoId ? SESSOES.get(sessaoId) : undefined
}

export function abrirSessao(conta: DadosDaConta): string {
  const id = randomUUID()
  SESSOES.set(id, conta)
  return id
}

export function encerrarSessao(sessaoId: string | undefined): void {
  if (sessaoId) SESSOES.delete(sessaoId)
}

export function corpoDaSessao(conta: DadosDaConta | undefined) {
  return { cliente: conta ? { nome: conta.perfil.nome, email: conta.perfil.email } : null }
}

export function autenticar(
  email: string,
  senha: string,
  base: BaseDaConta,
): DadosDaConta | undefined {
  const chave = email.trim().toLowerCase()
  if (chave === base.credenciais.email) {
    if (senha !== base.credenciais.senha) return undefined
    return {
      senha,
      demonstracao: true,
      perfil: { ...base.perfil },
      pedidos: base.pedidos,
      enderecos: base.enderecos.map((endereco) => ({ ...endereco })),
    }
  }
  const conta = CADASTRADAS.get(chave)
  return conta && conta.senha === senha ? conta : undefined
}

export type ErroDeCampo = { readonly campo: string; readonly mensagem: string }

const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const TELEFONE = /^\d{10,11}$/

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : ''
}

function senhaForte(senha: string): boolean {
  return senha.length >= 8 && /\p{L}/u.test(senha) && /\d/.test(senha)
}

const MENSAGEM_SENHA = 'A senha precisa de 8 caracteres, com letras e números.'
const MENSAGEM_EMAIL = 'Digite um e-mail válido, como nome@exemplo.com.br.'
const MENSAGEM_EMAIL_EM_USO = 'Já existe uma conta com este e-mail.'

export type Recusa = { readonly tipo: 'recusado'; readonly erros: readonly ErroDeCampo[] }
type Aceito<T> = { readonly tipo: 'ok'; readonly valor: T }

function errosDePessoa(dados: Record<string, unknown>): ErroDeCampo[] {
  const erros: ErroDeCampo[] = []
  if (texto(dados.nome).split(/\s+/).length < 2) {
    erros.push({ campo: 'nome', mensagem: 'Digite o nome completo.' })
  }
  if (!FORMATO_EMAIL.test(texto(dados.email))) {
    erros.push({ campo: 'email', mensagem: MENSAGEM_EMAIL })
  }
  if (!TELEFONE.test(texto(dados.telefone))) {
    erros.push({ campo: 'telefone', mensagem: 'Digite o telefone com DDD: 10 ou 11 números.' })
  }
  return erros
}

export function cadastrarConta(corpo: unknown, base: BaseDaConta): Aceito<DadosDaConta> | Recusa {
  const dados = (corpo ?? {}) as Record<string, unknown>
  const erros = errosDePessoa(dados)
  const cpf = texto(dados.cpf)
  const senha = typeof dados.senha === 'string' ? dados.senha : ''
  const email = texto(dados.email).toLowerCase()
  if (!/^\d{11}$/.test(cpf)) erros.push({ campo: 'cpf', mensagem: 'Confira o CPF.' })
  if (!senhaForte(senha)) erros.push({ campo: 'senha', mensagem: MENSAGEM_SENHA })
  if (email === base.credenciais.email || CADASTRADAS.has(email)) {
    erros.push({ campo: 'email', mensagem: MENSAGEM_EMAIL_EM_USO })
  }
  if (erros.length > 0) return { tipo: 'recusado', erros }

  const conta: DadosDaConta = {
    senha,
    demonstracao: false,
    perfil: {
      nome: texto(dados.nome),
      email,
      cpfMascarado: `***.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-**`,
      telefone: texto(dados.telefone),
    },
    pedidos: [],
    enderecos: [],
  }
  CADASTRADAS.set(email, conta)
  return { tipo: 'ok', valor: conta }
}

export function alterarPerfil(
  conta: DadosDaConta,
  corpo: unknown,
  base: BaseDaConta,
): Aceito<BaseDaConta['perfil']> | Recusa {
  const dados = (corpo ?? {}) as Record<string, unknown>
  const erros = errosDePessoa(dados)
  const email = texto(dados.email).toLowerCase()
  const anterior = conta.perfil.email
  if (email !== anterior) {
    if (conta.demonstracao) {
      erros.push({ campo: 'email', mensagem: 'O e-mail da conta de demonstração não muda.' })
    } else if (email === base.credenciais.email || CADASTRADAS.has(email)) {
      erros.push({ campo: 'email', mensagem: MENSAGEM_EMAIL_EM_USO })
    }
  }
  if (erros.length > 0) return { tipo: 'recusado', erros }

  conta.perfil = {
    ...conta.perfil,
    nome: texto(dados.nome),
    email,
    telefone: texto(dados.telefone),
  }
  if (!conta.demonstracao && email !== anterior) {
    CADASTRADAS.delete(anterior)
    CADASTRADAS.set(email, conta)
  }
  return { tipo: 'ok', valor: conta.perfil }
}

export function alterarSenha(
  conta: DadosDaConta,
  corpo: unknown,
): Aceito<{ mensagem: string }> | Recusa {
  const dados = (corpo ?? {}) as Record<string, unknown>
  const recusa = (campo: string, mensagem: string): Recusa => ({
    tipo: 'recusado',
    erros: [{ campo, mensagem }],
  })
  if (conta.demonstracao) {
    return recusa('senhaAtual', 'A senha da conta de demonstração não muda.')
  }
  if (dados.senhaAtual !== conta.senha) return recusa('senhaAtual', 'A senha atual não confere.')
  if (typeof dados.novaSenha !== 'string' || !senhaForte(dados.novaSenha)) {
    return recusa('novaSenha', MENSAGEM_SENHA)
  }
  conta.senha = dados.novaSenha
  return { tipo: 'ok', valor: { mensagem: 'Senha trocada.' } }
}

const CAMPOS_DO_ENDERECO = ['apelido', 'destinatario', 'logradouro', 'numero', 'bairro', 'cidade']

function lerEndereco(corpo: unknown): Aceito<Omit<EnderecoDoMock, 'id'>> | Recusa {
  const dados = (corpo ?? {}) as Record<string, unknown>
  const erros: ErroDeCampo[] = CAMPOS_DO_ENDERECO.filter((campo) => !texto(dados[campo])).map(
    (campo) => ({ campo, mensagem: 'Preencha este campo.' }),
  )
  if (!/^\d{8}$/.test(texto(dados.cep))) {
    erros.push({ campo: 'cep', mensagem: 'Digite o CEP completo, com 8 números.' })
  }
  if (!/^[A-Z]{2}$/.test(texto(dados.uf))) {
    erros.push({ campo: 'uf', mensagem: 'Escolha o estado.' })
  }
  if (erros.length > 0) return { tipo: 'recusado', erros }
  return {
    tipo: 'ok',
    valor: {
      apelido: texto(dados.apelido),
      destinatario: texto(dados.destinatario),
      cep: texto(dados.cep),
      logradouro: texto(dados.logradouro),
      numero: texto(dados.numero),
      complemento: texto(dados.complemento) || null,
      bairro: texto(dados.bairro),
      cidade: texto(dados.cidade),
      uf: texto(dados.uf),
      principal: dados.principal === true,
    },
  }
}

/** Sempre há um (e um só) principal enquanto houver endereço. */
function comUmPrincipal(lista: EnderecoDoMock[], preferido?: string): EnderecoDoMock[] {
  const principal =
    lista.find((e) => e.id === preferido && e.principal)?.id ??
    lista.find((e) => e.principal && e.id !== preferido)?.id ??
    lista[0]?.id
  return lista.map((endereco) => ({ ...endereco, principal: endereco.id === principal }))
}

export function criarEndereco(
  conta: DadosDaConta,
  corpo: unknown,
): Aceito<EnderecoDoMock[]> | Recusa {
  const lido = lerEndereco(corpo)
  if (lido.tipo !== 'ok') return lido
  const id = `end-${randomUUID().slice(0, 8)}`
  conta.enderecos = comUmPrincipal(
    [...conta.enderecos, { ...lido.valor, id } as EnderecoDoMock],
    id,
  )
  return { tipo: 'ok', valor: conta.enderecos }
}

export function alterarEndereco(
  conta: DadosDaConta,
  id: string,
  corpo: unknown,
): Aceito<EnderecoDoMock[]> | Recusa | { readonly tipo: 'nao_encontrado' } {
  if (!conta.enderecos.some((e) => e.id === id)) return { tipo: 'nao_encontrado' }
  const lido = lerEndereco(corpo)
  if (lido.tipo !== 'ok') return lido
  conta.enderecos = comUmPrincipal(
    conta.enderecos.map((e) => (e.id === id ? ({ ...lido.valor, id } as EnderecoDoMock) : e)),
    id,
  )
  return { tipo: 'ok', valor: conta.enderecos }
}

export function removerEndereco(
  conta: DadosDaConta,
  id: string,
): Aceito<EnderecoDoMock[]> | { readonly tipo: 'nao_encontrado' } {
  if (!conta.enderecos.some((e) => e.id === id)) return { tipo: 'nao_encontrado' }
  conta.enderecos = comUmPrincipal(conta.enderecos.filter((e) => e.id !== id))
  return { tipo: 'ok', valor: conta.enderecos }
}

const CHAVES_DO_RESUMO = [
  'numero',
  'feitoEm',
  'situacao',
  'total',
  'itens',
  'previsaoDeEntrega',
  'entregueEm',
  'documentos',
] as const

export function resumoDoPedido(pedido: PedidoDoMock): Record<string, unknown> {
  return Object.fromEntries(CHAVES_DO_RESUMO.map((chave) => [chave, pedido[chave]]))
}
