// T-0417: a arte do selo de frete por região — mesma do card (T-0313), agora também na galeria
// da página de produto. Região sem arte própria usa a de "todo o Brasil".
const CAMINHO_SELO_FRETE: Record<string, string> = {
  'Sul e Sudeste': '/img/selos/frete-sul-sudeste.gif',
  'todo o Brasil': '/img/selos/frete-brasil.gif',
}

export function caminhoDoSeloFrete(regiao: string | undefined): string {
  return (regiao && CAMINHO_SELO_FRETE[regiao]) || '/img/selos/frete-brasil.gif'
}
