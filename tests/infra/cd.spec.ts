import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { beforeAll, describe, expect, test } from 'vitest'

// T-1318 · REQ-13-18 · CA-13-14: só se publica o que o CI aprovou. Este teste lê o cd.yml como dado;
// a publicação de verdade só acontece no GitHub, depois do merge na main.

const raiz = join(import.meta.dirname, '..', '..')
const SHA_COMPLETO = /^[0-9a-f]{40}$/

type Passo = { name?: string; uses?: string; run?: string; with?: Record<string, unknown> }
type Job = {
  if?: string
  permissions?: Record<string, string>
  env?: Record<string, string>
  steps?: Passo[]
}
type Workflow = {
  on: {
    workflow_run?: { workflows?: string[]; types?: string[]; branches?: string[] }
    workflow_dispatch?: unknown
  } & Record<string, unknown>
  concurrency?: { group?: string; 'cancel-in-progress'?: boolean }
  permissions?: Record<string, string>
  jobs: Record<string, Job>
}

let cd: Workflow
let ci: { name: string }

beforeAll(() => {
  cd = parse(readFileSync(join(raiz, '.github', 'workflows', 'cd.yml'), 'utf8'))
  ci = parse(readFileSync(join(raiz, '.github', 'workflows', 'ci.yml'), 'utf8'))
})

const jobs = () => Object.values(cd.jobs)
const passos = () => jobs().flatMap((j) => j.steps ?? [])

describe('cd.yml: gatilhos', () => {
  test('dispara pelo workflow_run do CI, concluído, na main', () => {
    expect(cd.on.workflow_run?.workflows).toEqual([ci.name])
    expect(ci.name).toBe('CI')
    expect(cd.on.workflow_run?.types).toEqual(['completed'])
    expect(cd.on.workflow_run?.branches).toEqual(['main'])
  })

  test('também roda sob demanda', () => {
    expect('workflow_dispatch' in cd.on).toBe(true)
  })

  test('não dispara por push nem por pull_request', () => {
    expect(Object.keys(cd.on).sort()).toEqual(['workflow_dispatch', 'workflow_run'])
  })
})

describe('cd.yml: só publica o que o CI aprovou', () => {
  test('todo job só roda se o CI terminou com sucesso', () => {
    expect(jobs().length).toBeGreaterThan(0)
    for (const job of jobs()) {
      expect(job.if).toMatch(/github\.event\.workflow_run\.conclusion == 'success'/)
    }
  })

  test('o checkout é do SHA que o CI aprovou', () => {
    const checkout = passos().find((p) => p.uses?.startsWith('actions/checkout@'))
    expect(String(checkout?.with?.ref)).toMatch(/github\.event\.workflow_run\.head_sha/)
  })
})

describe('cd.yml: concorrência e permissões', () => {
  test('uma publicação de cada vez, sem cancelar a que está em curso', () => {
    expect(cd.concurrency?.group).toBeTruthy()
    expect(cd.concurrency?.['cancel-in-progress']).toBe(false)
  })

  test('as permissões são contents: read e packages: write, e nada além', () => {
    expect(cd.permissions).toEqual({ contents: 'read', packages: 'write' })
    for (const job of jobs()) {
      expect(job.permissions, 'nenhum job amplia as permissões').toBeUndefined()
    }
  })
})

describe('cd.yml: constrói, testa e só então publica', () => {
  test('constrói o alvo runtime', () => {
    const build = passos().find((p) => p.uses?.includes('docker/build-push-action'))
    expect(build?.with?.target).toBe('runtime')
    expect(build?.with?.push, 'o build não publica: a publicação vem depois da fumaça').not.toBe(
      true,
    )
  })

  test('roda a fumaça antes de entrar no registro e de publicar', () => {
    const lista = passos()
    const fumaca = lista.findIndex((p) => p.run?.includes('sh scripts/fumaca-imagem.sh'))
    const login = lista.findIndex((p) => p.uses?.includes('docker/login-action'))
    const publica = lista.findIndex((p) => p.run?.includes('docker push'))

    expect(fumaca).toBeGreaterThanOrEqual(0)
    expect(login).toBeGreaterThan(fumaca)
    expect(publica).toBeGreaterThan(login)
  })

  test('publica no ghcr.io com as tags do SHA aprovado e latest', () => {
    const job = jobs()[0]!
    const publica = passos().find((p) => p.run?.includes('docker push'))?.run ?? ''
    const login = passos().find((p) => p.uses?.includes('docker/login-action'))

    expect(login?.with?.registry).toBe('ghcr.io')
    expect(job.env?.SHA_APROVADO).toMatch(/github\.event\.workflow_run\.head_sha/)
    expect(publica).toMatch(/docker push "\$IMAGEM:\$SHA_APROVADO"/)
    expect(publica).toMatch(/docker push "\$IMAGEM:latest"/)
    expect(
      passos()
        .map((p) => p.run ?? '')
        .join('\n'),
    ).toMatch(/ghcr\.io\//)
  })
})

describe('cd.yml: toda action fixada por SHA', () => {
  test('nenhum "uses" usa tag ou branch', () => {
    const usos = passos()
      .map((p) => p.uses)
      .filter((uso): uso is string => Boolean(uso))

    expect(usos.length).toBeGreaterThan(0)
    for (const uso of usos) {
      expect(uso.split('@')[1], `"${uso}" não está fixado por SHA de 40 caracteres`).toMatch(
        SHA_COMPLETO,
      )
    }
  })
})
