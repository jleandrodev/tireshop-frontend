// T-1442 · REQ-14-12: um endereço de entrega da conta.
export type DadosDoEndereco = {
  readonly apelido: string
  readonly destinatario: string
  readonly cep: string
  readonly logradouro: string
  readonly numero: string
  readonly complemento: string | null
  readonly bairro: string
  readonly cidade: string
  readonly uf: string
  readonly principal: boolean
}

export type EnderecoDaConta = DadosDoEndereco & { readonly id: string }

export const UFS = [
  'AC',
  'AL',
  'AM',
  'AP',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MG',
  'MS',
  'MT',
  'PA',
  'PB',
  'PE',
  'PI',
  'PR',
  'RJ',
  'RN',
  'RO',
  'RR',
  'RS',
  'SC',
  'SE',
  'SP',
  'TO',
] as const

export function cepFormatado(cep: string): string {
  const digitos = cep.replace(/\D/g, '')
  return digitos.length === 8 ? `${digitos.slice(0, 5)}-${digitos.slice(5)}` : cep
}

/** As duas linhas que o cartão do endereço mostra. */
export function linhasDoEndereco(endereco: DadosDoEndereco): readonly string[] {
  const complemento = endereco.complemento ? `, ${endereco.complemento}` : ''
  return [
    `${endereco.logradouro}, ${endereco.numero}${complemento}`,
    `${endereco.bairro} · ${endereco.cidade}/${endereco.uf} · CEP ${cepFormatado(endereco.cep)}`,
  ]
}
