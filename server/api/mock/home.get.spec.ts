import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { PaginaInicialSchema } from '../../../layers/conteudo/adapters/http/pagina-inicial.schema'
import {
  montarListaDeProdutos,
  type CategoriaBase,
  type ProdutoBase,
} from '../../utils/mock-catalogo'
import { responderHome } from './home.get'

// T-0905 · REQ-09-16, REQ-09-17: o mock serve `GET /home` e a vitrine de ofertas. A lógica é pura
// (sem Nitro); a rota é conferida contra `pnpm dev` pelo e2e da Home (T-0913).

const raiz = join(import.meta.dirname, '..', '..', '..')
const chaveApiBase = 'NUXT_PUBLIC_API_BASE'
const originalApiBase = process.env[chaveApiBase]

afterEach(() => {
  if (originalApiBase === undefined) delete process.env[chaveApiBase]
  else process.env[chaveApiBase] = originalApiBase
})

function ler(caminho: string): unknown {
  return JSON.parse(readFileSync(join(raiz, 'mocks', 'fixtures', caminho), 'utf8'))
}

async function home(query: Record<string, unknown> = {}) {
  delete process.env[chaveApiBase]
  return responderHome({ query, instancia: '/api/mock/home' })
}

async function corpoDaHome(): Promise<unknown> {
  const resultado = await home()
  if (resultado.tipo !== 'ok') throw new Error('esperava sucesso: ' + JSON.stringify(resultado))
  return resultado.corpo
}

function imagensCitadas(valor: unknown): string[] {
  if (Array.isArray(valor)) return valor.flatMap(imagensCitadas)
  if (valor !== null && typeof valor === 'object') {
    return Object.entries(valor as Record<string, unknown>).flatMap(([chave, campo]) =>
      chave === 'src' && typeof campo === 'string' ? [campo] : imagensCitadas(campo),
    )
  }
  return []
}

describe('GET /api/mock/home', () => {
  test('devolve o conteúdo de mocks/fixtures/home.json', async () => {
    expect(await corpoDaHome()).toEqual(ler('home.json'))
  })

  test('a resposta valida no PaginaInicialSchema', async () => {
    expect(PaginaInicialSchema.safeParse(await corpoDaHome()).success).toBe(true)
  })

  test('toda imagem citada (banners e blog) existe em public/img', async () => {
    const imagens = imagensCitadas(await corpoDaHome())

    expect(imagens.length).toBe(3 * 2 + 3)
    for (const src of imagens) {
      expect(src.startsWith('/img/'), src).toBe(true)
      expect(existsSync(join(raiz, 'public', src)), `não existe public${src}`).toBe(true)
    }
  })

  test('nenhum dado de produto, loja ou avaliação vem embutido em /home', async () => {
    const chaves = Object.keys((await corpoDaHome()) as Record<string, unknown>)

    expect(chaves).not.toContain('produtos')
    expect(chaves).not.toContain('lojas')
    expect(chaves).not.toContain('avaliacoes')
  })

  test('?_falha=500 devolve problem+json', async () => {
    expect(await home({ _falha: '500' })).toMatchObject({
      tipo: 'falha',
      status: 500,
      corpo: { status: 500, type: expect.any(String), title: expect.any(String) },
    })
  })

  test('?_atraso=300 demora pelo menos 300 ms', async () => {
    const antes = Date.now()
    await home({ _atraso: '300' })
    // Mesma tolerância de navegacao.get.spec.ts: a precisão do relógio sob carga.
    expect(Date.now() - antes).toBeGreaterThanOrEqual(295)
  }, 10_000)

  test('GET /api/mock/produtos?vitrine=ofertas&porPagina=8 devolve os 8 da vitrine, o primeiro o 3084', () => {
    const resultado = montarListaDeProdutos(
      ler('_base/produtos.json') as ProdutoBase[],
      ler('_base/categorias.json') as CategoriaBase[],
      { vitrine: 'ofertas', porPagina: 8 },
    )

    if (!resultado.ok) throw new Error('esperava sucesso')
    const corpo = resultado.corpo as unknown as { itens: { id: string }[]; facetas: unknown[] }
    expect(corpo.itens).toHaveLength(8)
    expect(corpo.itens[0]?.id).toBe('3084')
    expect(corpo.facetas).toEqual([])
  })
})
