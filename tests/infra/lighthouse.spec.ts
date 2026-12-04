import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { describe, expect, test } from 'vitest'

// T-1309 · REQ-13-07 (RNF-03): o Lighthouse roda no CI em modo aviso para Home, listagem e produto.
// Lê os arquivos como dado; a execução de verdade é o job Lighthouse (e `bin/pnpm lighthouse`).

const raiz = join(import.meta.dirname, '..', '..')
const ler = (...caminho: string[]) => readFileSync(join(raiz, ...caminho), 'utf8')

type Assercao = [string, { maxNumericValue?: number }]
const rc = JSON.parse(ler('lighthouserc.json')) as {
  ci: {
    collect: {
      url: string[]
      numberOfRuns: number
      settings: { formFactor: string; throttlingMethod: string; throttling: { rttMs: number } }
    }
    assert: { assertions: Record<string, Assercao> }
    upload: { target: string; outputDir: string }
  }
}
const ci = parse(ler('.github', 'workflows', 'ci.yml')) as {
  jobs: Record<string, { name?: string; needs?: string[]; steps?: Array<Record<string, unknown>> }>
}
const pacote = JSON.parse(ler('package.json')) as {
  scripts: Record<string, string>
  devDependencies: Record<string, string>
  dependencies: Record<string, string>
}

describe('lighthouserc.json', () => {
  test('lista a Home, /c/pneus-para-carros, a página do produto 3084 e o blog', () => {
    const caminhos = rc.ci.collect.url.map((url) => new URL(url).pathname)

    expect(caminhos).toContain('/')
    expect(caminhos).toContain('/c/pneus-para-carros')
    expect(caminhos.some((c) => c.startsWith('/p/3084/'))).toBe(true)
    expect(caminhos).toContain('/blog')
    expect(caminhos).toContain('/blog/pneu-ressecado')
  })

  test('orçamento: LCP até 2.500 ms e CLS até 0,1, em nível warn; nenhum error', () => {
    const { assertions } = rc.ci.assert

    expect(assertions['largest-contentful-paint']).toEqual([
      'warn',
      expect.objectContaining({ maxNumericValue: 2500 }),
    ])
    expect(assertions['cumulative-layout-shift']).toEqual([
      'warn',
      expect.objectContaining({ maxNumericValue: 0.1 }),
    ])
    for (const [nome, [nivel]] of Object.entries(assertions)) {
      expect(nivel, `${nome} não pode ser error (modo aviso)`).not.toBe('error')
    }
  })

  test('perfil de celular, 4G simulado e 3 execuções por página', () => {
    const { settings, numberOfRuns } = rc.ci.collect

    expect(settings.formFactor).toBe('mobile')
    expect(settings.throttlingMethod).toBe('simulate')
    expect(settings.throttling.rttMs).toBe(150)
    expect(numberOfRuns).toBe(3)
  })

  test('grava o relatório em .lighthouseci/ (fora do git)', () => {
    expect(rc.ci.upload).toEqual({ target: 'filesystem', outputDir: '.lighthouseci' })
    expect(ler('.gitignore')).toMatch(/^\.lighthouseci\/$/m)
  })
})

describe('pnpm lighthouse e a dependência', () => {
  test('o script existe e roda o lhci contra o build', () => {
    expect(pacote.scripts.lighthouse).toBeTruthy()
    const script = ler(...pacote.scripts.lighthouse!.replace(/^sh /, '').split('/'))
    expect(script).toMatch(/lhci autorun/)
    expect(script).toMatch(/\.output\/server\/index\.mjs/)
  })

  test('@lhci/cli é a única dependência nova, só em devDependencies', () => {
    expect(pacote.devDependencies['@lhci/cli']).toBeTruthy()
    expect(pacote.dependencies['@lhci/cli']).toBeUndefined()
  })
})

describe('ci.yml: job Lighthouse', () => {
  const job = () => Object.entries(ci.jobs).find(([, j]) => j.name === 'Lighthouse')

  test('roda pnpm lighthouse na imagem do projeto, depois do build de produção', () => {
    const [, lighthouse] = job() ?? []
    const run = (lighthouse?.steps ?? []).map((p) => String(p.run ?? '')).join('\n')
    const constroiDev = lighthouse?.steps?.some(
      (p) =>
        String(p.uses ?? '').includes('docker/build-push-action') &&
        (p.with as Record<string, unknown>)?.target === 'dev',
    )

    expect(lighthouse, 'não existe um job chamado "Lighthouse"').toBeTruthy()
    expect(constroiDev).toBe(true)
    expect(run.indexOf('pnpm run build')).toBeGreaterThan(-1)
    expect(run.indexOf('pnpm run lighthouse')).toBeGreaterThan(run.indexOf('pnpm run build'))
  })

  test('guarda .lighthouseci/ como artefato, mesmo quando falha', () => {
    const [, lighthouse] = job() ?? []
    const upload = lighthouse?.steps?.find((p) => String(p.uses ?? '').includes('upload-artifact'))

    expect((upload?.with as Record<string, unknown>)?.path).toBe('.lighthouseci/')
    expect(upload?.if).toBe('always()')
  })

  test('está no needs do CI ok', () => {
    const [id] = job() ?? []
    expect(ci.jobs['ci-ok']?.needs).toContain(id)
  })
})
