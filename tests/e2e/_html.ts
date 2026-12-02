// T-1304/T-1305: leitura do HTML do servidor, sem navegador e sem JavaScript (spec 13, seção 6:
// "o que só aparece depois da hidratação não conta"). Expressões regulares bastam: o HTML é o do
// próprio Nuxt, bem formado, e só se leem tags de cabeçalho, títulos e blocos de JSON-LD.

function atributo(tag: string, nome: string): string | undefined {
  const achado = tag.match(new RegExp(`\\b${nome}="([^"]*)"`))
  return achado ? decodificar(achado[1]!) : undefined
}

function decodificar(texto: string): string {
  return texto
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

export function tituloDoDocumento(html: string): string {
  return decodificar(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '').trim()
}

export function meta(html: string, nome: string): string | undefined {
  const tag = [...html.matchAll(/<meta\b[^>]*>/g)]
    .map((m) => m[0])
    .find((t) => atributo(t, 'name') === nome)
  return tag ? atributo(tag, 'content') : undefined
}

export function canonicas(html: string): string[] {
  return [...html.matchAll(/<link\b[^>]*>/g)]
    .map((m) => m[0])
    .filter((t) => atributo(t, 'rel') === 'canonical')
    .map((t) => atributo(t, 'href') ?? '')
}

/** Os níveis dos títulos (`h1`…`h6`), na ordem do documento. */
export function niveisDeTitulo(html: string): number[] {
  const corpo = html.slice(html.indexOf('<body'))
  return [...corpo.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]))
}

export function textoSemTags(html: string): string {
  const corpo = html.slice(html.indexOf('<body'))
  return decodificar(corpo.replace(/<script\b[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

/** O texto de cada `<script type="application/ld+json">`, como veio. */
export function blocosDeJsonLd(html: string): string[] {
  return [
    ...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
  ].map((m) => m[1]!)
}
