import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// T-1315 · REQ-13-15: a documentação final diz como rodar, implantar e ligar o backend real, e o
// que ela cita existe.

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const ler = (caminho: string) => readFileSync(join(RAIZ, caminho), 'utf8')

function markdowns(pasta: string): string[] {
  return readdirSync(join(RAIZ, pasta)).flatMap((nome) => {
    const caminho = `${pasta}/${nome}`
    if (statSync(join(RAIZ, caminho)).isDirectory()) return markdowns(caminho)
    return nome.endsWith('.md') && !caminho.includes('_templates') ? [caminho] : []
  })
}

const variaveis = (() => {
  const config = ler('nuxt.config.ts')
  const bloco = /runtimeConfig:\s*\{\s*public:\s*\{([\s\S]*?)\n {4}\},/.exec(config)?.[1] ?? ''
  return [...bloco.matchAll(/^\s{6}(\w+):/gm)].map(
    (achado) => `NUXT_PUBLIC_${achado[1]!.replace(/([A-Z])/g, '_$1').toUpperCase()}`,
  )
})()

describe('documentação final', () => {
  it('toda variável do runtimeConfig está no .env.example e na tabela do README, com padrão e descrição', () => {
    expect(variaveis.length).toBeGreaterThanOrEqual(5)
    const exemplo = ler('.env.example')
    const readme = ler('README.md')
    for (const variavel of variaveis) {
      expect(exemplo, variavel).toMatch(new RegExp(`^${variavel}=`, 'm'))
      expect(readme, variavel).toMatch(
        new RegExp(`^\\| \`${variavel}\` \\| \\S.* \\| \\S.* \\|$`, 'm'),
      )
    }
  })

  it('todo script citado no README existe no package.json', () => {
    const { scripts } = JSON.parse(ler('package.json')) as { scripts: Record<string, string> }
    const citados = [...ler('README.md').matchAll(/bin\/pnpm ([a-z][\w:-]*)/g)]
      .map((achado) => achado[1]!)
      .filter((nome) => !['install', 'exec', 'add', 'audit'].includes(nome))
    expect(citados.length).toBeGreaterThan(5)
    expect(citados.filter((nome) => !(nome in scripts))).toEqual([])
  })

  it('todo link relativo de docs/, specs/ e do README aponta para arquivo que existe', () => {
    const quebrados = ['README.md', ...markdowns('docs'), ...markdowns('specs')].flatMap(
      (arquivo) =>
        [
          ...ler(arquivo)
            .replace(/```[\s\S]*?```/g, '')
            .replace(/`[^`\n]*`/g, '``')
            .matchAll(/\]\(([^)\s]+)\)/g),
        ]
          .map((achado) => achado[1]!)
          .filter((destino) => !/^([a-z]+:|#)/.test(destino))
          .filter((destino) => !existsSync(join(RAIZ, dirname(arquivo), destino.split('#')[0]!)))
          .map((destino) => `${arquivo} -> ${destino}`),
    )
    expect(quebrados).toEqual([])
  })

  it('o README tem as seções de rodar, testar, implantar e ligar o backend real', () => {
    const readme = ler('README.md')
    for (const secao of [
      'Como rodar',
      'Como testar',
      'Como implantar',
      'Como ligar o backend real',
    ]) {
      expect(readme).toMatch(new RegExp(`^## ${secao}$`, 'm'))
    }
    for (const trecho of [
      'bin/pnpm install',
      'bin/pnpm dev',
      'sh scripts/conferir-ambiente.sh',
      'docker compose --profile prod up',
      'Access-Control-Allow-Credentials',
      'Cache-Control',
      '/api/mock/**',
      'leitor de tela',
    ]) {
      expect(readme).toContain(trecho)
    }
  })

  it('docs/entrega.md tem os seis critérios do PRD, cada um com a prova', () => {
    const linhas = ler('docs/entrega.md')
      .split('\n')
      .filter((linha) => /^\| [1-6] \|/.test(linha))
    expect(linhas).toHaveLength(6)
    for (const linha of linhas) expect(linha).toMatch(/`[^`]+`/)
  })

  it('CA-13-12: entrega:conferir roda as provas e imprime o checklist dos seis critérios', () => {
    const { scripts } = JSON.parse(ler('package.json')) as { scripts: Record<string, string> }
    expect(scripts['entrega:conferir']).toBe('node scripts/conferir-entrega.ts')
    const roteiro = ler('scripts/conferir-entrega.ts')
    for (const prova of [
      'lint',
      'typecheck',
      'test:cobertura',
      'tests/contract',
      'test:e2e',
      'test:e2e:backend-externo',
      'specs.spec.ts',
    ]) {
      expect(roteiro).toContain(prova)
    }
    for (let n = 1; n <= 6; n++) expect(roteiro).toContain(`'${n}. `)
  })

  it('todo ADR tem "Como verificar" apontando para um teste que existe', () => {
    const adrs = markdowns('docs/adr').filter((caminho) => /\/\d{4}-/.test(caminho))
    expect(adrs.length).toBeGreaterThanOrEqual(14)
    for (const adr of adrs) {
      const secao = /## Como verificar\n([\s\S]*?)(\n## |$)/.exec(ler(adr))?.[1] ?? ''
      const testes = [
        ...secao.matchAll(/`((?:tests|layers|server|scripts)\/[^`]+\.spec\.ts)`/g),
      ].map((achado) => achado[1]!)
      expect(testes.length, adr).toBeGreaterThan(0)
      for (const teste of testes)
        expect(existsSync(join(RAIZ, teste)), `${adr}: ${teste}`).toBe(true)
    }
  })
})

// T-1714 · REQ-17-05: o plano de rastreamento acompanha o código.
describe('plano de rastreamento', () => {
  it('todo evento de medicao.ts está na tabela de docs/tracking.md', () => {
    const tipos = ler('layers/shared/domain/medicao.ts').split('export type EventoDeMedicao =')[1]!
    const eventos = [
      ...tipos.split('export type Medidor')[0]!.matchAll(/'([a-z_]+_[a-z_]+|search|login)'/g),
    ]
      .map((achado) => achado[1]!)
      .filter((nome) => !['avise_me', 'item_list_name'].includes(nome))
    const plano = ler('docs/tracking.md')

    expect(new Set(eventos).size).toBeGreaterThanOrEqual(19)
    expect(eventos.filter((nome) => !plano.includes(`| \`${nome}\` |`))).toEqual([])
  })
})
