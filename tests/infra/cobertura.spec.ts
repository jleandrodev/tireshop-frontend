import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import {
  CAMADAS_COBERTAS,
  CONTEXTOS,
  FORA_DA_COBERTURA,
  limitesPorContexto,
} from '../../scripts/cobertura-contextos'

// T-1313 · REQ-13-13: 90% de linhas, funções e ramos em domain/ e application/ de CADA contexto.
// Este teste confere a configuração; o limite em si é cobrado por `pnpm test:cobertura` (rodá-lo
// daqui seria a suíte dentro da suíte).

const RAIZ = fileURLToPath(new URL('../..', import.meta.url))

function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome)
    return statSync(caminho).isDirectory() ? arquivos(caminho) : [caminho]
  })
}

const dasRegras = CONTEXTOS.flatMap((contexto) =>
  CAMADAS_COBERTAS.flatMap((camada) => {
    try {
      return arquivos(join(RAIZ, 'layers', contexto, camada))
    } catch {
      return []
    }
  }),
)

describe('cobertura por contexto', () => {
  it('a lista de contextos é a das pastas de layers/', () => {
    const pastas = readdirSync(join(RAIZ, 'layers')).filter((nome) => !nome.startsWith('_'))
    expect([...CONTEXTOS].sort()).toEqual(pastas.sort())
  })

  it('cada contexto tem o próprio limite de 90% em domain/ e em application/', () => {
    const limites = limitesPorContexto()
    for (const contexto of CONTEXTOS) {
      for (const camada of CAMADAS_COBERTAS) {
        expect(limites[`layers/${contexto}/${camada}/**`]).toEqual({
          statements: 90,
          branches: 90,
          functions: 90,
          lines: 90,
        })
      }
    }
    const config = readFileSync(join(RAIZ, 'vitest.config.ts'), 'utf8')
    expect(config).toContain('thresholds: limitesPorContexto()')
    expect(config).toContain('exclude: FORA_DA_COBERTURA')
  })

  it('só testes, fábricas, falsos e a API pública ficam fora da conta', () => {
    expect(FORA_DA_COBERTURA).toEqual([
      'layers/**/*.spec.ts',
      'layers/*/index.ts',
      'layers/**/__fabricas__/**',
      'layers/**/__falsos__/**',
    ])
  })

  it('nenhum arquivo de regra usa istanbul ignore, v8 ignore ou c8 ignore', () => {
    expect(dasRegras.length).toBeGreaterThan(50)
    const comIgnore = dasRegras.filter((caminho) =>
      /(istanbul|v8|c8)\s+ignore/.test(readFileSync(caminho, 'utf8')),
    )
    expect(comIgnore).toEqual([])
  })

  it('o CI roda test:cobertura, guarda o relatório e escreve o resumo por contexto', () => {
    const ci = parse(readFileSync(join(RAIZ, '.github/workflows/ci.yml'), 'utf8')) as {
      jobs: { testes: { steps: Array<{ run?: string; uses?: string; with?: { path?: string } }> } }
    }
    const passos = ci.jobs.testes.steps
    expect(passos.some((p) => p.run?.includes('pnpm run test:cobertura'))).toBe(true)
    expect(
      passos.some(
        (p) => p.uses?.startsWith('actions/upload-artifact') && p.with?.path === 'coverage/',
      ),
    ).toBe(true)
    expect(
      passos.some(
        (p) =>
          p.run?.includes('scripts/resumo-cobertura.ts') && p.run.includes('$GITHUB_STEP_SUMMARY'),
      ),
    ).toBe(true)
  })
})
