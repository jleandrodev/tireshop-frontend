import { falha, ok, type Result } from '#layers/shared'
import { umInstitucional } from '../../domain/__fabricas__/institucional'
import { umaPaginaEmBlocos } from '../../domain/__fabricas__/pagina-em-blocos'
import { umaPaginaInicial } from '../../domain/__fabricas__/pagina-inicial'
import {
  osResumosDePoliticas,
  umaPolitica,
  umaPoliticaDeGarantia,
  umaPoliticaDePerguntasFrequentes,
} from '../../domain/__fabricas__/politica'
import type { Institucional } from '../../domain/institucional'
import type { ResumoDePolitica } from '../../domain/menu-de-politicas'
import type { PaginaEmBlocos } from '../../domain/pagina-em-blocos'
import type { PaginaInicial } from '../../domain/pagina-inicial'
import type { Politica } from '../../domain/politica'
import {
  paginaNaoEncontrada,
  type ConteudoRepository,
  type ErroDeConteudo,
  type PaginaNaoEncontrada,
} from '../../domain/portas'

// T-0901 (docs/testing.md, "Portas falsas"): em memória. Por padrão responde a Home de
// `home.json` (a fábrica); conta as chamadas, para quem precisa provar que buscou uma vez só.
// T-1003: as políticas — por padrão os 8 resumos de `politicas.json` e três páginas (trocas,
// garantia, perguntas frequentes); slug que não está lá vira `PaginaNaoEncontrada`. Cada método
// prepara o próprio sucesso e a própria falha, independentes.
export type ConteudoRepositoryFalso = ConteudoRepository & {
  programarSucesso: (pagina: PaginaInicial) => void
  programarFalha: (erro: ErroDeConteudo) => void
  programarPoliticas: (resumos: ResumoDePolitica[]) => void
  programarFalhaDasPoliticas: (erro: ErroDeConteudo) => void
  programarPolitica: (politica: Politica) => void
  programarFalhaDaPolitica: (erro: ErroDeConteudo) => void
  programarInstitucional: (institucional: Institucional) => void
  programarFalhaDoInstitucional: (erro: ErroDeConteudo) => void
  /** T-2103: a landing page; por padrão só a `modelo` existe. */
  programarPaginaEmBlocos: (pagina: PaginaEmBlocos) => void
  programarFalhaDaPaginaEmBlocos: (erro: ErroDeConteudo) => void
  /** `total`: chamadas a `paginaInicial` (T-0901); as das políticas e do institucional são
   *  contadas à parte. */
  readonly chamadas: {
    total: number
    politicas: number
    politica: string[]
    institucional: number
    pagina: string[]
  }
}

export function criarConteudoRepositoryFalso(): ConteudoRepositoryFalso {
  let resposta: Result<PaginaInicial, ErroDeConteudo> = ok(umaPaginaInicial())
  let respostaDasPoliticas: Result<ResumoDePolitica[], ErroDeConteudo> = ok(osResumosDePoliticas())
  const paginas = new Map<string, Politica>(
    [umaPolitica(), umaPoliticaDeGarantia(), umaPoliticaDePerguntasFrequentes()].map((politica) => [
      politica.slug,
      politica,
    ]),
  )
  let falhaDaPolitica: ErroDeConteudo | undefined
  let respostaDoInstitucional: Result<Institucional, ErroDeConteudo> = ok(umInstitucional())
  const paginasEmBlocos = new Map<string, PaginaEmBlocos>([['modelo', umaPaginaEmBlocos()]])
  let falhaDaPaginaEmBlocos: ErroDeConteudo | undefined
  const chamadas = {
    total: 0,
    politicas: 0,
    politica: [] as string[],
    institucional: 0,
    pagina: [] as string[],
  }

  return {
    chamadas,
    programarSucesso: (pagina) => {
      resposta = ok(pagina)
    },
    programarFalha: (erro) => {
      resposta = falha(erro)
    },
    programarPoliticas: (resumos) => {
      respostaDasPoliticas = ok(resumos)
    },
    programarFalhaDasPoliticas: (erro) => {
      respostaDasPoliticas = falha(erro)
    },
    programarPolitica: (politica) => {
      paginas.set(politica.slug, politica)
      falhaDaPolitica = undefined
    },
    programarFalhaDaPolitica: (erro) => {
      falhaDaPolitica = erro
    },
    programarInstitucional: (institucional) => {
      respostaDoInstitucional = ok(institucional)
    },
    programarFalhaDoInstitucional: (erro) => {
      respostaDoInstitucional = falha(erro)
    },
    programarPaginaEmBlocos: (pagina) => {
      paginasEmBlocos.set(pagina.slug, pagina)
      falhaDaPaginaEmBlocos = undefined
    },
    programarFalhaDaPaginaEmBlocos: (erro) => {
      falhaDaPaginaEmBlocos = erro
    },
    pagina: async (slug): Promise<Result<PaginaEmBlocos, PaginaNaoEncontrada | ErroDeConteudo>> => {
      chamadas.pagina.push(slug.valor)
      if (falhaDaPaginaEmBlocos) return falha(falhaDaPaginaEmBlocos)
      const pagina = paginasEmBlocos.get(slug.valor)
      return pagina ? ok(pagina) : falha(paginaNaoEncontrada(slug.valor))
    },
    institucional: async () => {
      chamadas.institucional += 1
      return respostaDoInstitucional
    },
    paginaInicial: async () => {
      chamadas.total += 1
      return resposta
    },
    politicas: async () => {
      chamadas.politicas += 1
      return respostaDasPoliticas
    },
    politica: async (slug): Promise<Result<Politica, PaginaNaoEncontrada | ErroDeConteudo>> => {
      chamadas.politica.push(slug.valor)
      if (falhaDaPolitica) return falha(falhaDaPolitica)
      const politica = paginas.get(slug.valor)
      return politica ? ok(politica) : falha(paginaNaoEncontrada(slug.valor))
    },
  }
}
