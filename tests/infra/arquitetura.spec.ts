import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, test } from 'vitest'

// T-0004 · REQ-00-03: a estrutura de layers existe e a regra de dependência entre camadas e entre
// contextos é verificada pelo lint (ADR 0002). Como em T-0002, escreve um arquivo de prova com a
// violação, roda `pnpm lint` de verdade e confere a reprovação; depois remove e confere a baseline.

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

function lintPassa(): boolean {
  try {
    execFileSync('pnpm', ['run', 'lint'], { cwd: raiz, stdio: 'pipe' })
    return true
  } catch {
    return false
  }
}

// T-1212: só o arquivo de prova, não o projeto inteiro — o caso é o import dele, e um `pnpm lint`
// completo por caso deixaria a suíte lenta sem provar nada a mais.
function lintDoArquivoPassa(caminhoRelativo: string): boolean {
  try {
    execFileSync('pnpm', ['exec', 'eslint', caminhoRelativo], { cwd: raiz, stdio: 'pipe' })
    return true
  } catch {
    return false
  }
}

function escrever(caminhoRelativo: string, conteudo: string): string {
  const caminho = join(raiz, caminhoRelativo)
  mkdirSync(dirname(caminho), { recursive: true })
  writeFileSync(caminho, conteudo)
  return caminho
}

const arquivosDeProva: string[] = []
function prova(caminhoRelativo: string, conteudo: string): void {
  arquivosDeProva.push(escrever(caminhoRelativo, conteudo))
}

afterEach(() => {
  for (const arquivo of arquivosDeProva.splice(0)) {
    rmSync(arquivo, { force: true })
  }
})

describe('arquitetura: a regra de dependência entre camadas e contextos é verificada', () => {
  test('domain/ reprova importar vue, #imports, zod ou qualquer adapters/', () => {
    prova(
      'layers/catalogo/domain/_prova-vue.ts',
      "import { ref } from 'vue'\nexport const resultado = ref(1)\n",
    )
    prova(
      'layers/catalogo/domain/_prova-imports.ts',
      "import { useRuntimeConfig } from '#imports'\nexport const resultado = useRuntimeConfig()\n",
    )
    prova(
      'layers/catalogo/domain/_prova-zod.ts',
      "import { z } from 'zod'\nexport const resultado = z.string()\n",
    )
    prova(
      'layers/catalogo/domain/_prova-adapters.ts',
      "import { x } from '../adapters/http/produto.schema'\nexport const resultado = x\n",
    )

    expect(lintPassa()).toBe(false)
  }, 30_000)

  // T-1602 · REQ-16-01: o Blog é um contexto como os outros.
  test('o contexto blog só é importado pela API pública', () => {
    const caminho = 'layers/catalogo/application/_prova-blog.ts'
    prova(caminho, "import { x } from '../../blog/domain/artigo'\nexport const resultado = x\n")

    expect(lintDoArquivoPassa(caminho)).toBe(false)
  }, 30_000)

  test('application/ reprova importar adapters/ ou ui/', () => {
    prova(
      'layers/catalogo/application/_prova-adapters.ts',
      "import { x } from '../adapters/http/produto'\nexport const resultado = x\n",
    )
    prova(
      'layers/catalogo/application/_prova-ui.ts',
      "import Card from '../ui/components/Card.vue'\nexport const resultado = Card\n",
    )

    expect(lintPassa()).toBe(false)
  }, 30_000)

  test('ui/ reprova importar adapters/', () => {
    prova(
      'layers/catalogo/ui/_prova.ts',
      "import { x } from '../adapters/http/produto'\nexport const resultado = x\n",
    )

    expect(lintPassa()).toBe(false)
  }, 30_000)

  test('um contexto reprova importar caminho interno de outro contexto', () => {
    prova(
      'layers/catalogo/application/_prova-cruzado.ts',
      "import { x } from '../../carrinho/domain/carrinho'\nexport const resultado = x\n",
    )

    expect(lintPassa()).toBe(false)
  }, 30_000)

  test('$fetch, useFetch e fetch reprovam fora de adapters/http e de server/', () => {
    prova(
      'layers/catalogo/application/_prova-fetch.ts',
      'export function chama() {\n  return $fetch("/api")\n}\n',
    )

    expect(lintPassa()).toBe(false)
  }, 30_000)

  test('a mesma chamada é aprovada dentro de adapters/http', () => {
    prova(
      'layers/catalogo/adapters/http/_prova-fetch.ts',
      'export function chama() {\n  return $fetch("/api")\n}\n',
    )

    expect(lintPassa()).toBe(true)
  }, 30_000)

  // T-1212 · REQ-12-24 (ADR 0009): Lojas não enxerga o e-commerce, nem pela API pública.
  test.each([
    ['~~/layers/carrinho', 'carrinho'],
    ['#layers/entrega', 'entrega'],
    ['../../conteudo', 'conteudo'],
    ['~~/layers/carrinho/index', 'carrinho-index'],
  ])(
    'layers/lojas/ reprova importar %s, mesmo pela API pública',
    (origem, nome) => {
      const arquivo = `layers/lojas/application/_prova-${nome}.ts`
      prova(arquivo, `import { x } from '${origem}'\nexport const resultado = x\n`)

      expect(lintDoArquivoPassa(arquivo)).toBe(false)
    },
    30_000,
  )

  test('layers/lojas/ aprova importar a API pública do Catálogo', () => {
    const arquivo = 'layers/lojas/adapters/http/_prova-catalogo.ts'
    prova(
      arquivo,
      "import { lerProdutoResumo } from '#layers/catalogo'\n" +
        "import type { ProdutoResumo } from '~~/layers/catalogo/index'\n" +
        'export const resultado: [typeof lerProdutoResumo, ProdutoResumo?] = [lerProdutoResumo]\n',
    )

    expect(lintDoArquivoPassa(arquivo)).toBe(true)
  }, 30_000)

  test('aprova a estrutura vazia criada nesta task', () => {
    expect(lintPassa()).toBe(true)
  }, 30_000)
})
