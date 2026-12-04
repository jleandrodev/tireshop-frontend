import { falha, ok, type Result } from '#layers/shared'
import {
  umArtigo,
  umaCategoriaDoBlog,
  umaPaginaDeArtigos,
  umaPaginaDoBlog,
  umasAvaliacoes,
  umAutor,
} from '../../domain/__fabricas__/blog'
import type { AvaliacoesDoArtigoGateway, BlogRepository } from '../../domain/portas'

// T-1606 (docs/testing.md, "Portas falsas"): em memória; guarda as chamadas; `programar` troca a
// resposta de um método, `programarFalha` vale para a próxima chamada dele.
type Respostas<P> = {
  [M in keyof P]: P[M] extends (...args: never[]) => Promise<Result<infer T, unknown>> ? T : never
}

type Erros<P> = {
  [M in keyof P]: P[M] extends (...args: never[]) => Promise<Result<unknown, infer E>> ? E : never
}

export type Chamada = { readonly metodo: string; readonly argumentos: readonly unknown[] }

function falso<P>(respostas: Respostas<P>) {
  const chamadas: Chamada[] = []
  const falhas = new Map<keyof P, unknown>()
  const porta = {} as Record<keyof P, unknown>
  for (const metodo of Object.keys(respostas) as (keyof P)[]) {
    porta[metodo] = async (...argumentos: unknown[]) => {
      chamadas.push({ metodo: String(metodo), argumentos })
      if (falhas.has(metodo)) {
        const erro = falhas.get(metodo)
        falhas.delete(metodo)
        return falha(erro)
      }
      return ok(respostas[metodo])
    }
  }
  return {
    ...(porta as unknown as P),
    chamadas,
    programar: <M extends keyof P>(metodo: M, resposta: Respostas<P>[M]) => {
      respostas[metodo] = resposta
    },
    programarFalha: <M extends keyof P>(metodo: M, erro: Erros<P>[M]) => {
      falhas.set(metodo, erro)
    },
  }
}

export function criarBlogRepositoryFalso() {
  return falso<BlogRepository>({
    pagina: umaPaginaDoBlog(),
    artigos: umaPaginaDeArtigos(),
    artigo: umArtigo(),
    categorias: [{ slug: 'pneus', nome: 'Pneus' }],
    categoria: umaCategoriaDoBlog(),
    autores: [umAutor()],
    autor: umAutor(),
    sitemap: [{ tipo: 'artigo', slug: 'quando-trocar-o-pneu', atualizadoEm: '2026-04-02' }],
  })
}

export function criarAvaliacoesDoArtigoGatewayFalso() {
  return falso<AvaliacoesDoArtigoGateway>({
    listar: umasAvaliacoes(),
    enviar: { mensagem: 'Recebemos a sua avaliação.' },
  })
}
