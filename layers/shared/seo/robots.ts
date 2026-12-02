import type { Robots } from './metadados'

// T-1302 · REQ-13-02 (ADR 0011): o `robots` segue o ambiente. Fora de produção
// (`NUXT_PUBLIC_INDEXAVEL` diferente de `true`), toda página leva `noindex, nofollow` e o
// `robots.txt` bloqueia tudo — homologação nunca entra no índice por engano. Em produção, vale o
// que a página pediu (ex.: `noindex, follow` na listagem filtrada). Funções puras: quem lê a
// configuração é `useMetadados` (página) e `server/routes/robots.txt.ts`.

export type OpcoesDeIndexacao = {
  readonly indexavel: boolean
}

export function robotsDaPagina(pedido: Robots, opcoes: OpcoesDeIndexacao): Robots {
  return opcoes.indexavel ? pedido : 'noindex, nofollow'
}

/** `NUXT_PUBLIC_INDEXAVEL` chega como texto ou booleano; só `true` libera (o padrão é não indexar). */
export function ehIndexavel(valor: unknown): boolean {
  return valor === true || valor === 'true'
}

/** A origem do site, sem barra no fim (`NUXT_PUBLIC_SITE_URL`). */
export function origemDoSite(siteUrl: string): string {
  return new URL(siteUrl).origin
}

export function textoDoRobotsTxt(opcoes: OpcoesDeIndexacao & { readonly siteUrl: string }): string {
  if (!opcoes.indexavel) {
    return ['User-agent: *', 'Disallow: /', ''].join('\n')
  }
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    '',
    `Sitemap: ${origemDoSite(opcoes.siteUrl)}/sitemap.xml`,
    '',
  ].join('\n')
}
