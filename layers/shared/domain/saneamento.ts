// T-1704 · REQ-17-04 (RNF-08): o que um endereço pode levar para a medição. Só passam os
// parâmetros de campanha e de listagem; número de pedido, destino de volta, texto de mensagem e
// qualquer parâmetro desconhecido ficam de fora.
const PARAMETROS_PERMITIDOS =
  /^(utm_[a-z_]+|gclid|gbraid|wbraid|fbclid|msclkid|pagina|ordem|marca|medida|largura|altura|aro|p)$/

const PEDIDO = /^\/minha-conta\/pedidos\/[^/]+/
const ROTAS_DA_CONTA = /^\/(entrar|recuperar-senha|minha-conta)(\/|$)/

export function ehRotaDaConta(caminho: string): boolean {
  return ROTAS_DA_CONTA.test(caminho)
}

/** `caminho` é interno (`/p/1?x=y#z`); devolve o caminho que pode ser medido. */
export function sanearCaminho(caminho: string): string {
  const url = new URL(caminho, 'http://site')
  const pathname = url.pathname.replace(PEDIDO, '/minha-conta/pedidos/:numero')
  const mantidos = [...url.searchParams].filter(([nome]) => PARAMETROS_PERMITIDOS.test(nome))
  const consulta = new URLSearchParams(mantidos).toString()
  return consulta ? `${pathname}?${consulta}` : pathname
}

export type CliqueDeContato = 'clique_whatsapp' | 'clique_telefone' | 'clique_rede'

const REDES = /(^|\.)(instagram|facebook|youtube|tiktok|linkedin|twitter|x)\.com$/
const WHATSAPP = /(^|\.)(wa\.me|whatsapp\.com)$/

/** Que contato um link abre, e o destino sem a consulta (o texto da mensagem não sai). `null`:
 *  não é link de contato. Os números são os das lojas, publicados no site. */
export function cliqueDeContato(href: string): { nome: CliqueDeContato; destino: string } | null {
  if (href.startsWith('tel:')) return { nome: 'clique_telefone', destino: href }
  if (!/^https?:\/\//.test(href)) return null
  const url = new URL(href)
  const whatsapp = WHATSAPP.test(url.hostname)
  if (!whatsapp && !REDES.test(url.hostname)) return null
  const destino = whatsapp
    ? (url.searchParams.get('phone') ?? url.pathname.replace(/\D/g, ''))
    : `${url.hostname}${url.pathname}`
  return { nome: whatsapp ? 'clique_whatsapp' : 'clique_rede', destino }
}
