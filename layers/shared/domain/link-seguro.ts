/**
 * Um link vindo da API vai direto para o `href` da página, e o Vue não bloqueia `javascript:`.
 * O navegador ignora espaços e caracteres de controle no esquema, por isso eles saem antes da conferência.
 * Link perigoso vira texto vazio: a tela trata como "sem link" e o resto da página continua.
 */
export function semEsquemaPerigoso(href: string): string {
  const esquema = [...href].filter((c) => c > ' ').join('')
  return /^(javascript|data|vbscript):/i.test(esquema) ? '' : href
}
