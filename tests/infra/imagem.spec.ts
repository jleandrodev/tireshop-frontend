import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { beforeAll, describe, expect, test } from 'vitest'

// T-1317 · REQ-13-17 · CA-13-13: a imagem de produção sobe, responde e encerra limpo. Este teste lê
// o Dockerfile, o compose.yaml, o script de fumaça e o ci.yml como dado. Quem prova o comportamento
// de verdade (200, 404, uid, código de saída) é `sh scripts/fumaca-imagem.sh`, que o job Imagem roda.

const raiz = join(import.meta.dirname, '..', '..')
const ler = (...caminho: string[]) => readFileSync(join(raiz, ...caminho), 'utf8')

type Passo = { uses?: string; run?: string; with?: Record<string, unknown> }
type Job = { name?: string; needs?: string | string[]; steps?: Passo[] }

let dockerfile: string
let compose: {
  services: Record<
    string,
    { profiles?: string[]; ports?: string[]; build?: { target?: string } } | undefined
  >
}
let fumaca: string
let ci: { jobs: Record<string, Job> }

/** Os estágios do Dockerfile, pelo nome do `AS`, com as instruções de cada um. */
function estagios(texto: string): Map<string, string> {
  const mapa = new Map<string, string>()
  const partes = texto.split(/^(?=FROM\s)/m).filter((p) => p.startsWith('FROM'))
  for (const parte of partes) {
    const nome = parte.match(/^FROM\s+\S+\s+AS\s+(\S+)/i)?.[1]
    if (nome) mapa.set(nome, parte)
  }
  return mapa
}

/** As instruções de um estágio, sem os comentários (que podem citar o que não é copiado). */
function semComentarios(texto: string): string {
  return texto
    .split('\n')
    .filter((linha) => !linha.trimStart().startsWith('#'))
    .join('\n')
}

beforeAll(() => {
  dockerfile = ler('Dockerfile')
  compose = parse(ler('compose.yaml'))
  fumaca = ler('scripts', 'fumaca-imagem.sh')
  ci = parse(ler('.github', 'workflows', 'ci.yml'))
})

describe('Dockerfile: os alvos de produção', () => {
  test('tem os alvos build e runtime', () => {
    const nomes = [...estagios(dockerfile).keys()]
    expect(nomes).toContain('build')
    expect(nomes).toContain('runtime')
  })

  test('o runtime parte de Node 22 slim, define NODE_ENV=production e roda como node', () => {
    const runtime = semComentarios(estagios(dockerfile).get('runtime') ?? '')
    const versaoPadrao = dockerfile.match(/^ARG NODE_VERSION=(.+)$/m)?.[1]

    expect(runtime).toMatch(/^FROM node:\$\{NODE_VERSION\}-[a-z]+-slim AS runtime/m)
    expect(versaoPadrao).toBe('22')
    expect(runtime).toMatch(/NODE_ENV=production/)
    expect(runtime).toMatch(/^USER node$/m)
  })

  test('o runtime inicia em forma exec, com o Node como PID 1', () => {
    const runtime = semComentarios(estagios(dockerfile).get('runtime') ?? '')
    const cmd = runtime.match(/^CMD\s+(.+)$/m)?.[1] ?? ''

    expect(cmd, 'o CMD tem de estar em forma exec (JSON)').toMatch(/^\[/)
    expect(JSON.parse(cmd)).toEqual(['node', '.output/server/index.mjs'])
    expect(runtime, 'sem ENTRYPOINT de shell na frente do Node').not.toMatch(/^ENTRYPOINT/m)
  })

  test('o runtime tem HEALTHCHECK', () => {
    const runtime = semComentarios(estagios(dockerfile).get('runtime') ?? '')
    expect(runtime).toMatch(/^HEALTHCHECK\s/m)
  })

  test('o runtime só copia a saída do build (e as fixtures do mock, para o modo demonstração)', () => {
    const runtime = semComentarios(estagios(dockerfile).get('runtime') ?? '')
    const copias = [...runtime.matchAll(/^(?:COPY|ADD)\s+(.+)$/gm)].map((m) => m[1]!)

    expect(copias.length).toBeGreaterThan(0)
    for (const copia of copias) {
      expect(copia, `"${copia}" não vem do estágio build`).toMatch(/^--from=build\s/)
      const origem = copia.split(/\s+/)[1]
      expect(['/app/.output', '/app/mocks/fixtures']).toContain(origem)
    }
  })

  test('o runtime não leva tests/, docs/, specs/, node_modules de desenvolvimento nem .env', () => {
    const runtime = semComentarios(estagios(dockerfile).get('runtime') ?? '')
    for (const proibido of ['tests', 'docs', 'specs', 'node_modules', '.env', 'COPY . ']) {
      expect(runtime, `o runtime cita "${proibido}"`).not.toContain(proibido)
    }
    expect(runtime, 'o runtime não instala dependências').not.toMatch(/pnpm|npm install/)
  })

  test('o .env não entra nem no contexto do build', () => {
    expect(ler('.dockerignore').split('\n')).toContain('.env')
  })
})

describe('compose.yaml: o serviço app-prod', () => {
  test('está no perfil prod, constrói o runtime e publica a porta 3001', () => {
    const servico = compose.services['app-prod']

    expect(servico, 'não existe o serviço app-prod').toBeTruthy()
    expect(servico?.build?.target).toBe('runtime')
    expect(servico?.profiles).toEqual(['prod'])
    expect(servico?.ports).toContain('3001:3000')
  })

  test('fica fora do `docker compose up` comum (o serviço app não tem perfil)', () => {
    expect(compose.services['app']?.profiles).toBeUndefined()
    expect(compose.services['app-prod']?.profiles?.length).toBeGreaterThan(0)
  })
})

describe('scripts/fumaca-imagem.sh: prova o CA-13-13', () => {
  // T-1437 · REQ-14-07
  test('pede a Home do mock interno por um Host que o contêiner não alcança', () => {
    expect(fumaca).toMatch(/host: 'loja\.invalid:3001'/)
  })

  test('é sh POSIX e para no primeiro erro', () => {
    expect(fumaca.split('\n')[0]).toBe('#!/usr/bin/env sh')
    expect(fumaca).toMatch(/^set -eu$/m)
    expect(fumaca).not.toMatch(/\[\[|\bfunction\b|\$\{[A-Za-z_]+,,\}/)
  })

  test('constrói o alvo runtime (ou usa a imagem já construída, no CI)', () => {
    expect(fumaca).toMatch(/docker build --target runtime/)
    expect(fumaca).toMatch(/FUMACA_IMAGEM/)
  })

  test('sobe o app com NUXT_PUBLIC_API_BASE em outra origem', () => {
    expect(fumaca).toMatch(/NUXT_PUBLIC_API_BASE=http:\/\//)
  })

  test('confere / em 200 e /api/mock/navegacao em 404', () => {
    expect(fumaca).toMatch(/http:\/\/127\.0\.0\.1:3000\/\)"\n\[ "\$codigo" = 200 \]/)
    expect(fumaca).toMatch(
      /http:\/\/127\.0\.0\.1:3000\/api\/mock\/navegacao\)"\n\[ "\$codigo" = 404 \]/,
    )
  })

  test('confere que id -u não é 0', () => {
    expect(fumaca).toMatch(/id -u/)
    expect(fumaca).toMatch(/\[ "\$uid" != 0 \]/)
  })

  test('confere que, depois do docker stop, o código de saída é 0', () => {
    expect(fumaca).toMatch(/docker stop/)
    expect(fumaca).toMatch(/\{\{\.State\.ExitCode\}\}/)
    expect(fumaca).toMatch(/\[ "\$saida" = 0 \]/)
  })

  test('limpa os contêineres e a rede que criou, mesmo se falhar', () => {
    expect(fumaca).toMatch(/trap limpar EXIT/)
    expect(fumaca).toMatch(/docker rm -f/)
    expect(fumaca).toMatch(/docker network rm/)
  })
})

describe('ci.yml: o job Imagem', () => {
  const job = () => Object.values(ci.jobs).find((j) => j.name === 'Imagem')

  test('constrói o runtime com cache e roda a fumaça', () => {
    const passos = job()?.steps ?? []
    const build = passos.find((p) => p.uses?.includes('docker/build-push-action'))
    const run = passos.map((p) => p.run ?? '').join('\n')

    expect(job(), 'não existe um job chamado "Imagem"').toBeTruthy()
    expect(build?.with?.target).toBe('runtime')
    expect(build?.with?.['cache-from']).toMatch(/type=gha/)
    expect(run).toMatch(/sh scripts\/fumaca-imagem\.sh/)
  })

  test('está no needs do CI ok', () => {
    const id = Object.entries(ci.jobs).find(([, j]) => j.name === 'Imagem')?.[0]
    const needs = ci.jobs['ci-ok']?.needs
    expect(Array.isArray(needs) ? needs : [needs]).toContain(id)
  })
})
