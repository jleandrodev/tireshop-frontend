// T-1302 · REQ-13-02 (ADR 0011): o `robots.txt` segue o ambiente — `NUXT_PUBLIC_INDEXAVEL=true`
// libera (e aponta o sitemap); qualquer outro valor bloqueia tudo. O texto sai da função pura.
import { defineEventHandler, setResponseHeader } from 'h3'
import { ehIndexavel, textoDoRobotsTxt } from '../../layers/shared/seo/robots'

export default defineEventHandler((event) => {
  const { indexavel, siteUrl } = useRuntimeConfig(event).public
  setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8')
  return textoDoRobotsTxt({ indexavel: ehIndexavel(indexavel), siteUrl: String(siteUrl) })
})
