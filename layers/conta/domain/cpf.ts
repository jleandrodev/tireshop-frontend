// T-1439 · REQ-14-09: o cadastro é só de pessoa física. O CPF é conferido pelos dígitos
// verificadores antes de sair do navegador.
function digitoVerificador(base: string): number {
  let soma = 0
  for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (base.length + 1 - i)
  const resto = (soma * 10) % 11
  return resto === 10 ? 0 : resto
}

export function somenteDigitos(texto: string): string {
  return texto.replace(/\D/g, '')
}

export function cpfValido(texto: string): boolean {
  const digitos = somenteDigitos(texto)
  if (digitos.length !== 11 || /^(\d)\1{10}$/.test(digitos)) return false
  return (
    digitoVerificador(digitos.slice(0, 9)) === Number(digitos[9]) &&
    digitoVerificador(digitos.slice(0, 10)) === Number(digitos[10])
  )
}

/** Para o campo, enquanto a pessoa digita: "000.000.000-00". */
export function mascararCpf(texto: string): string {
  const d = somenteDigitos(texto).slice(0, 11)
  const partes = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 9)].filter(Boolean).join('.')
  return d.length > 9 ? `${partes}-${d.slice(9)}` : partes
}
