import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  FIXTURES_DE_ERRO,
  INVENTARIO,
  PROBLEMA,
  SCHEMAS_DE_APOIO,
  type EntradaDoInventario,
} from './_inventario'
import {
  carregarOpenApi,
  DOCS_API,
  FIXTURES,
  lerFixture,
  listarOperacoes,
  tornarEstrito,
  validarContraSchema,
  type Operacao,
} from './_validador'

// T-1311 · REQ-13-12, CA-13-11 (ADR 0004): o contrato não tem buraco. Cada operação do
// openapi.yaml está no inventário (`_inventario.ts`) com schema Zod, fixtures e rota de mock; cada
// fixture valida no Zod e no OpenAPI; o Zod não é mais frouxo que o OpenAPI no primeiro nível; a
// lógica pura de cada rota de mock responde um corpo que o Zod aceita. Complementa openapi.spec.ts
// (T-0009), que valida as fixtures só contra o OpenAPI.
//
// Carregado no topo do módulo (e não em beforeAll) porque os test() são gerados na coleção.

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- schema do OpenAPI, dinâmico
type Json = any

const raiz = join(import.meta.dirname, '..', '..')
const doc = carregarOpenApi()
const esquemas = doc.components.schemas as Record<string, Json>
const operacoes = listarOperacoes(doc)
const porOperacao = new Map(INVENTARIO.map((entrada) => [entrada.operacao, entrada]))

function operacaoDo(entrada: EntradaDoInventario): Operacao {
  const op = operacoes.find((o) => o.onde === entrada.operacao)
  if (!op) throw new Error(`${entrada.operacao} não existe no openapi.yaml`)
  return op
}

/** Schema OpenAPI da resposta 2xx em JSON da operação. */
function schemaDeSucesso(op: Operacao): Json {
  const resposta = Object.entries<Json>(doc.paths[op.caminho][op.metodo].responses).find(
    ([status]) => status.startsWith('2'),
  )
  return resposta?.[1].content?.['application/json']?.schema
}

function schemaDoCorpo(op: Operacao): Json {
  return doc.paths[op.caminho][op.metodo].requestBody?.content?.['application/json']?.schema
}

/** Campos obrigatórios do primeiro nível, com `$ref` e `allOf` resolvidos. */
function obrigatorios(schema: Json): string[] {
  return (tornarEstrito(schema, esquemas).required ?? []) as string[]
}

function arquivosEm(pasta: string, filtro: (caminho: string) => boolean): string[] {
  const saida: string[] = []
  for (const nome of readdirSync(pasta)) {
    const caminho = join(pasta, nome)
    if (statSync(caminho).isDirectory()) saida.push(...arquivosEm(caminho, filtro))
    else if (filtro(caminho)) saida.push(caminho)
  }
  return saida
}

function errosZod(schema: { safeParse: (d: unknown) => Json }, dado: unknown): string[] {
  const resultado = schema.safeParse(dado)
  if (resultado.success) return []
  return resultado.error.issues.map(
    (i: { path: unknown[]; message: string }) => `${i.path.join('.') || '/'}: ${i.message}`,
  )
}

function semCampo(dado: Record<string, unknown>, campo: string): Record<string, unknown> {
  const copia = structuredClone(dado)
  delete copia[campo]
  return copia
}

describe('o inventário cobre o openapi.yaml (CA-13-11)', () => {
  test('o openapi.yaml tem as 50 operações do contrato', () => {
    expect(operacoes).toHaveLength(50)
  })

  test.each(operacoes.map((o) => [o.onde, o.operationId]))(
    '%s (%s) está no inventário',
    (onde, operationId) => {
      const entrada = porOperacao.get(onde)
      expect(entrada, `${onde} fora de tests/contract/_inventario.ts`).toBeDefined()
      expect(entrada!.operationId).toBe(operationId)
    },
  )

  test('o inventário não tem operação que o openapi.yaml não conhece, nem repetida', () => {
    const doOpenApi = new Set(operacoes.map((o) => o.onde))
    expect(INVENTARIO.filter((e) => !doOpenApi.has(e.operacao)).map((e) => e.operacao)).toEqual([])
    expect(porOperacao.size).toBe(INVENTARIO.length)
  })

  test('todo *.schema.ts de adaptador está no inventário', () => {
    const noInventario = new Set([
      ...INVENTARIO.flatMap((e) => [e.resposta.arquivo, e.requisicao?.arquivo]),
      PROBLEMA.arquivo,
      ...SCHEMAS_DE_APOIO.map((s) => s.arquivo),
    ])
    const doDisco = arquivosEm(join(raiz, 'layers'), (c) =>
      /\/adapters\/http\/[^/]+\.schema\.ts$/.test(c),
    ).map((c) => relative(raiz, c))

    expect(doDisco.length).toBeGreaterThan(0)
    expect(doDisco.filter((arquivo) => !noInventario.has(arquivo)).sort()).toEqual([])
  })

  test('todo schema citado no inventário é exportado pelo arquivo que ele aponta', async () => {
    const citados = [
      ...INVENTARIO.flatMap((e) => (e.requisicao ? [e.resposta, e.requisicao] : [e.resposta])),
      PROBLEMA,
      ...SCHEMAS_DE_APOIO,
    ]
    for (const { arquivo, schema } of citados) {
      const modulo = (await import(join(raiz, arquivo))) as Record<string, unknown>
      expect(Object.values(modulo), `${arquivo} não exporta o schema do inventário`).toContain(
        schema,
      )
    }
  })

  test('toda rota de server/api/mock/ está no inventário', () => {
    const noInventario = new Set(INVENTARIO.map((e) => e.rotaDeMock))
    const doDisco = arquivosEm(
      join(raiz, 'server', 'api', 'mock'),
      (c) => c.endsWith('.ts') && !c.endsWith('.spec.ts'),
    ).map((c) => relative(raiz, c))

    expect(doDisco.filter((rota) => !noInventario.has(rota)).sort()).toEqual([])
    expect(
      INVENTARIO.filter((e) => !doDisco.includes(e.rotaDeMock)).map((e) => e.rotaDeMock),
    ).toEqual([])
  })

  test.each(INVENTARIO.map((e) => [e.operacao, e]))(
    '%s: as fixtures do inventário são as que o openapi.yaml cita',
    (_onde, entrada) => {
      const op = operacaoDo(entrada)
      const deSucesso = op.respostas
        .filter((r) => r.status.startsWith('2'))
        .flatMap((r) => r.exemplos.map((e) => e.arquivoFixture))
      expect([...entrada.fixturesDeResposta].sort()).toEqual([...new Set(deSucesso)].sort())
      expect([...entrada.fixturesDeRequisicao].sort()).toEqual(
        op.exemplosDoCorpo.map((e) => e.arquivoFixture).sort(),
      )
    },
  )
})

describe('cada fixture de resposta valida no Zod e no OpenAPI da operação', () => {
  const casos = INVENTARIO.flatMap((entrada) =>
    entrada.fixturesDeResposta.map((fixture) => [entrada.operacao, fixture, entrada] as const),
  )

  test.each(casos)('%s ← %s', (_onde, fixture, entrada) => {
    const dado = lerFixture(fixture)
    const zod = errosZod(entrada.resposta.schema, dado)
    expect(zod, `Zod (${entrada.resposta.arquivo}):\n${zod.join('\n')}`).toEqual([])
    const openapi = validarContraSchema(dado, schemaDeSucesso(operacaoDo(entrada)), esquemas)
    expect(openapi, `OpenAPI:\n${openapi.join('\n')}`).toEqual([])
  })
})

describe('cada fixture de requisição valida no corpo do OpenAPI (e no Zod, quando há)', () => {
  const casos = INVENTARIO.flatMap((entrada) =>
    entrada.fixturesDeRequisicao.map((fixture) => [entrada.operacao, fixture, entrada] as const),
  )

  test.each(casos)('%s → %s', (_onde, fixture, entrada) => {
    const dado = lerFixture(fixture)
    const openapi = validarContraSchema(dado, schemaDoCorpo(operacaoDo(entrada)), esquemas)
    expect(openapi, `OpenAPI:\n${openapi.join('\n')}`).toEqual([])
    if (entrada.requisicao) {
      const zod = errosZod(entrada.requisicao.schema, dado)
      expect(zod, `Zod (${entrada.requisicao.arquivo}):\n${zod.join('\n')}`).toEqual([])
    }
  })
})

describe('o Zod não é mais frouxo que o OpenAPI: sem um campo obrigatório, o Zod recusa', () => {
  const casos = INVENTARIO.flatMap((entrada) => {
    const op = operacaoDo(entrada)
    const daResposta = entrada.fixturesDeResposta.flatMap((fixture) =>
      obrigatorios(schemaDeSucesso(op)).map(
        (campo) => [`${entrada.operacao} ← ${fixture}`, campo, fixture, entrada.resposta] as const,
      ),
    )
    const daRequisicao = entrada.requisicao
      ? entrada.fixturesDeRequisicao.flatMap((fixture) =>
          obrigatorios(schemaDoCorpo(op)).map(
            (campo) =>
              [`${entrada.operacao} → ${fixture}`, campo, fixture, entrada.requisicao!] as const,
          ),
        )
      : []
    return [...daResposta, ...daRequisicao]
  })
  const deErro = FIXTURES_DE_ERRO.flatMap((fixture) =>
    obrigatorios({ $ref: '#/components/schemas/Problema' }).map(
      (campo) => [`problem+json ← ${fixture}`, campo, fixture, PROBLEMA] as const,
    ),
  )

  test('há campos obrigatórios para remover', () => {
    expect(casos.length).toBeGreaterThan(INVENTARIO.length)
  })

  test.each([...casos, ...deErro])('%s sem `%s`', (_onde, campo, fixture, alvo) => {
    const dado = lerFixture(fixture) as Record<string, unknown>
    expect(campo in dado, `${fixture} não tem o campo obrigatório ${campo}`).toBe(true)
    expect(
      alvo.schema.safeParse(semCampo(dado, campo)).success,
      `${alvo.arquivo} aceita a resposta sem \`${campo}\`, que o OpenAPI exige`,
    ).toBe(false)
  })
})

describe('cada rota de server/api/mock/ responde 200 com um corpo que valida no Zod', () => {
  const chave = 'NUXT_PUBLIC_API_BASE'
  const original = process.env[chave]

  beforeAll(() => {
    delete process.env[chave]
  })
  afterAll(() => {
    if (original === undefined) delete process.env[chave]
    else process.env[chave] = original
  })

  test.each(INVENTARIO.map((e) => [e.operacao, e.rotaDeMock, e] as const))(
    '%s (%s)',
    async (_onde, _rota, entrada) => {
      const resultado = await entrada.chamarMock()
      expect(resultado.tipo, JSON.stringify(resultado)).toBe('ok')
      const zod = errosZod(entrada.resposta.schema, resultado.corpo)
      expect(zod, `Zod (${entrada.resposta.arquivo}):\n${zod.join('\n')}`).toEqual([])
    },
  )
})

describe('as respostas de erro validam como problem+json nos dois lados', () => {
  test.each(FIXTURES_DE_ERRO)('%s', (fixture) => {
    const dado = lerFixture(fixture)
    const zod = errosZod(PROBLEMA.schema, dado)
    expect(zod, `Zod (${PROBLEMA.arquivo}):\n${zod.join('\n')}`).toEqual([])
    const openapi = validarContraSchema(dado, { $ref: '#/components/schemas/Problema' }, esquemas)
    expect(openapi, `OpenAPI:\n${openapi.join('\n')}`).toEqual([])
  })

  test('as fixtures de erro são as que o openapi.yaml cita como problem+json', () => {
    const citadas = new Set<string>()
    for (const resposta of Object.values<Json>(doc.components.responses)) {
      for (const exemplo of Object.values<Json>(
        resposta.content?.['application/problem+json']?.examples ?? {},
      )) {
        citadas.add(String(exemplo.externalValue).replace(/^\.?\/?examples\//, ''))
      }
    }
    expect([...citadas].sort()).toEqual([...FIXTURES_DE_ERRO].sort())
  })
})

describe('mocks/fixtures/ é igual a docs/api/examples/', () => {
  const exemplos = join(DOCS_API, 'examples')
  const listar = (pasta: string) =>
    arquivosEm(pasta, () => true)
      .map((c) => relative(pasta, c))
      .filter((c) => !c.endsWith('.gitkeep'))
      .sort()

  test('os dois lados têm os mesmos arquivos', () => {
    expect(listar(FIXTURES)).toEqual(listar(exemplos))
  })

  test.each(listar(exemplos))('%s é idêntico byte a byte', (arquivo) => {
    expect(
      readFileSync(join(FIXTURES, arquivo)).equals(readFileSync(join(exemplos, arquivo))),
      `${arquivo} mudou só de um lado (rode bin/pnpm mocks:sincronizar)`,
    ).toBe(true)
  })
})
