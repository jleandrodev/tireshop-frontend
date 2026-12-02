import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'

// T-1316 · REQ-13-16: as specs são coerentes, toda task está fechada e toda pendência tem destino.
// Porta para TypeScript tudo o que `scripts/handoff/conferir_specs.py` conferia (ids, campos,
// camadas, requisitos, ordem de execução do roadmap, RF e RNF do PRD) e acrescenta o fechamento da
// entrega (critérios 1 a 3 do PRD): nenhuma task aberta, toda task `[x]` com data e todo item de
// "Pendências" com destino (`[task T-xxxx]`, `[cliente Dn]` ou `[encerrada: motivo]`).
//
// Cada conferência é uma função pura sobre o texto dos arquivos (`Repositorio`). O bloco "o
// verificador enxerga defeito" roda as mesmas funções contra cópias do repositório com um defeito
// plantado, para provar que cada regra reprova de verdade, não só que o repositório passa.

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

const CAMPOS = ['Requisito', 'Camada', 'Teste primeiro', 'Pronto quando', 'Arquivos'] as const
const CAMADAS = new Set(['domínio', 'aplicação', 'adaptador', 'mock', 'ui', 'e2e', 'infra'])
const TASK_DA_ENTREGA = 'T-1316'
const DESTINO = /^- \[(?:task (T-\d{4})|cliente (D\d+)|encerrada: [^\]\n]+)\]/

interface Modulo {
  nome: string
  spec: string
  tasks: string
}

interface Repositorio {
  modulos: Modulo[]
  roadmap: string
  prd: string
  pendencias: string
}

interface Task {
  id: string
  modulo: string
  estado: string
  titulo: string
  bloco: string
  requisitos: string[]
  dependencias: string[]
}

// ---------------------------------------------------------------------------------- leitura

function lerRepositorio(): Repositorio {
  const specs = join(raiz, 'specs')
  const modulos = readdirSync(specs)
    .filter((nome) => /^\d\d-/.test(nome) && statSync(join(specs, nome)).isDirectory())
    .sort()
    .map((nome) => ({
      nome,
      spec: lerSeExiste(join(specs, nome, 'spec.md')),
      tasks: lerSeExiste(join(specs, nome, 'tasks.md')),
    }))
  return {
    modulos,
    roadmap: lerSeExiste(join(specs, 'roadmap.md')),
    prd: lerSeExiste(join(raiz, 'docs', 'prd.md')),
    pendencias: lerSeExiste(join(raiz, 'docs', 'pendencias.md')),
  }
}

function lerSeExiste(caminho: string): string {
  return existsSync(caminho) ? readFileSync(caminho, 'utf-8') : ''
}

/** Os blocos `### ...` de um `tasks.md`, sem o `### ` (como o `re.split` do verificador original). */
function blocosDeTask(tasks: string): string[] {
  return tasks.split(/^### /m).slice(1)
}

function campo(bloco: string, nome: string): string | undefined {
  return new RegExp(`\\*\\*${nome}:\\*\\*\\s*([^\\n]+)`).exec(bloco)?.[1]
}

function tasksDoModulo(modulo: Modulo): Task[] {
  return blocosDeTask(modulo.tasks).flatMap((bloco) => {
    const titulo = /^\[(.)\]\s*(T-\d{4})\s*·\s*(.+)/.exec(bloco)
    if (!titulo) return []
    return [
      {
        id: titulo[2]!,
        modulo: modulo.nome,
        estado: titulo[1]!,
        titulo: titulo[3]!.trim(),
        bloco,
        requisitos: [...(campo(bloco, 'Requisito') ?? '').matchAll(/REQ-\d\d-\d+/g)].map(
          (m) => m[0],
        ),
        dependencias: [...(campo(bloco, 'Depende de') ?? '').matchAll(/T-\d{4}/g)].map((m) => m[0]),
      },
    ]
  })
}

function todasAsTasks(repo: Repositorio): Task[] {
  return repo.modulos.flatMap(tasksDoModulo)
}

function requisitosDaSpec(modulo: Modulo): Set<string> {
  const nn = modulo.nome.slice(0, 2)
  return new Set(
    [...modulo.spec.matchAll(new RegExp(`\\|\\s*(REQ-${nn}-\\d+)\\s*\\|`, 'g'))].map((m) => m[1]!),
  )
}

/** O texto de uma seção `## <título>` de um Markdown, até o próximo `## ` (ou o fim). */
function secao(texto: string, titulo: RegExp): string {
  const linhas = texto.split('\n')
  const inicio = linhas.findIndex((linha) => titulo.test(linha))
  if (inicio < 0) return ''
  const fim = linhas.findIndex((linha, i) => i > inicio && linha.startsWith('## '))
  return linhas.slice(inicio + 1, fim < 0 ? undefined : fim).join('\n')
}

function itensDePendencias(modulo: Modulo): string[] {
  return secao(modulo.tasks, /^## Pendências/)
    .split('\n')
    .filter((linha) => linha.startsWith('- '))
}

// ---------------------------------------------------------------------------- conferências

function conferirModulos(repo: Repositorio): string[] {
  return repo.modulos.flatMap((modulo) => {
    if (!modulo.spec || !modulo.tasks) return [`${modulo.nome}: falta spec.md ou tasks.md`]
    if (requisitosDaSpec(modulo).size === 0) {
      return [`${modulo.nome}: spec sem requisitos REQ-${modulo.nome.slice(0, 2)}-xx`]
    }
    return []
  })
}

function conferirTitulosEIds(repo: Repositorio): string[] {
  return repo.modulos.flatMap((modulo) =>
    blocosDeTask(modulo.tasks).flatMap((bloco) => {
      const titulo = /^\[.\]\s*(T-\d{4})\s*·\s*(.+)/.exec(bloco)
      if (!titulo) {
        return [
          `${modulo.nome}: título de task fora do padrão: ${bloco.split('\n')[0]!.slice(0, 60)}`,
        ]
      }
      const id = titulo[1]!
      return id.slice(2, 4) === modulo.nome.slice(0, 2)
        ? []
        : [`${id}: número não bate com o módulo ${modulo.nome.slice(0, 2)}`]
    }),
  )
}

function conferirIdsRepetidos(repo: Repositorio): string[] {
  const vistos = new Set<string>()
  return todasAsTasks(repo).flatMap((task) => {
    if (vistos.has(task.id)) return [`${task.id}: id repetido`]
    vistos.add(task.id)
    return []
  })
}

function conferirCampos(repo: Repositorio): string[] {
  return todasAsTasks(repo).flatMap((task) =>
    CAMPOS.filter((nome) => !new RegExp(`\\*\\*${nome}:\\*\\*`).test(task.bloco)).map(
      (nome) => `${task.id}: falta o campo '${nome}'`,
    ),
  )
}

function conferirCamadas(repo: Repositorio): string[] {
  return todasAsTasks(repo).flatMap((task) => {
    const camada = campo(task.bloco, 'Camada')
    if (camada === undefined) return []
    const valor = camada.trim().toLowerCase()
    return CAMADAS.has(valor) ? [] : [`${task.id}: camada desconhecida '${valor}'`]
  })
}

function conferirTestePrimeiro(repo: Repositorio): string[] {
  return todasAsTasks(repo)
    .filter((task) => !/\*\*Teste primeiro:\*\*\s*`[^`]+`/.test(task.bloco))
    .map((task) => `${task.id}: 'Teste primeiro' sem o caminho do arquivo de teste`)
}

function conferirRequisitosCitados(repo: Repositorio): string[] {
  return repo.modulos.flatMap((modulo) => {
    const existentes = requisitosDaSpec(modulo)
    return tasksDoModulo(modulo).flatMap((task) =>
      [...new Set(task.requisitos)]
        .filter((req) => !existentes.has(req))
        .map((req) => `${task.id}: cita ${req}, que não existe na spec do módulo`),
    )
  })
}

function conferirRequisitosAtendidos(repo: Repositorio): string[] {
  return repo.modulos.flatMap((modulo) => {
    const atendidos = new Set(tasksDoModulo(modulo).flatMap((task) => task.requisitos))
    return [...requisitosDaSpec(modulo)]
      .filter((req) => !atendidos.has(req))
      .sort()
      .map((req) => `${modulo.nome}: ${req} sem task`)
  })
}

/**
 * A ordem de execução: a do comentário `ordem-de-execucao` do roadmap
 * (`<!-- ordem-de-execucao: 00, 01, 12:T-1201..T-1213, 09, ... -->`); sem ele, a dos módulos em
 * ordem numérica. Dentro de um módulo (ou trecho), a ordem é a do arquivo `tasks.md`.
 */
function ordemDeExecucao(repo: Repositorio): { ordem: string[]; erros: string[] } {
  const naOrdemDosArquivos = todasAsTasks(repo).map((task) => task.id)
  const marca = /<!--\s*ordem-de-execucao:\s*([^>]+?)\s*-->/.exec(repo.roadmap)
  if (!marca) return { ordem: naOrdemDosArquivos, erros: [] }
  const erros: string[] = []
  const nova: string[] = []
  for (const trecho of marca[1]!.split(',').map((parte) => parte.trim())) {
    const m = /^(\d\d)(?::(T-\d{4})\.\.(T-\d{4}))?$/.exec(trecho)
    if (!m) {
      erros.push(`roadmap: trecho de ordem inválido: ${trecho}`)
      continue
    }
    const [, nn, de, ate] = m
    nova.push(
      ...naOrdemDosArquivos.filter(
        (id) => id.slice(2, 4) === nn && (de === undefined || (de <= id && id <= ate!)),
      ),
    )
  }
  const cobre =
    nova.length === naOrdemDosArquivos.length &&
    [...nova].sort().every((id, i) => id === [...naOrdemDosArquivos].sort()[i])
  if (!cobre) {
    erros.push(
      `roadmap: a ordem de execução não cobre cada task exatamente uma vez (${nova.length} de ${naOrdemDosArquivos.length})`,
    )
    return { ordem: naOrdemDosArquivos, erros }
  }
  return { ordem: nova, erros }
}

function conferirOrdem(repo: Repositorio): string[] {
  return ordemDeExecucao(repo).erros
}

function conferirDependencias(repo: Repositorio): string[] {
  const { ordem } = ordemDeExecucao(repo)
  const posicao = new Map(ordem.map((id, i) => [id, i]))
  const porId = new Map(todasAsTasks(repo).map((task) => [task.id, task]))
  return ordem.flatMap((id) =>
    (porId.get(id)?.dependencias ?? []).flatMap((dep) => {
      if (!porId.has(dep)) return [`${id}: depende de ${dep}, que não existe`]
      return posicao.get(dep)! >= posicao.get(id)!
        ? [`${id}: depende de ${dep}, que vem depois na ordem de execução`]
        : []
    }),
  )
}

function conferirPrd(repo: Repositorio): string[] {
  const doPrd = [...repo.prd.matchAll(/\|\s*(RN?F-\d+)\s*\|/g)].map((m) => m[1]!)
  const citados = new Set(
    repo.modulos.flatMap((modulo) =>
      [...modulo.spec.matchAll(/\b(RN?F-\d+)\b/g)].map((m) => m[1]!),
    ),
  )
  return [...new Set(doPrd)]
    .filter((id) => !citados.has(id))
    .sort()
    .map((id) => `PRD: ${id} não aparece em nenhuma spec`)
}

function conferirTasksFechadas(repo: Repositorio): string[] {
  return todasAsTasks(repo)
    .filter((task) => task.estado !== 'x')
    .filter((task) => !(task.id === TASK_DA_ENTREGA && task.estado !== '!'))
    .map((task) => `${task.id}: está [${task.estado}] em ${task.modulo}/tasks.md`)
}

/** Data no fim do título, como os `tasks.md` registram: `### [x] T-0304 · Título · 2026-12-02` (ou ` — `). */
function conferirDatas(repo: Repositorio): string[] {
  return todasAsTasks(repo)
    .filter((task) => task.estado === 'x')
    .filter((task) => !/\s[·—]\s\d{4}-\d{2}-\d{2}\s*$/.test(task.bloco.split('\n')[0]!))
    .map(
      (task) =>
        `${task.id}: [x] sem data no título (formato: ### [x] T-xxxx · Título · AAAA-MM-DD)`,
    )
}

function conferirDestinos(repo: Repositorio): string[] {
  return repo.modulos.flatMap((modulo) =>
    itensDePendencias(modulo)
      .filter((item) => !DESTINO.test(item))
      .map((item) => `${modulo.nome}: pendência sem destino: ${item.slice(0, 70)}`),
  )
}

function duvidasDoPrd(prd: string): Set<string> {
  return new Set([...secao(prd, /^## 10\./).matchAll(/^\|\s*(D\d+)\s*\|/gm)].map((m) => m[1]!))
}

function conferirDuvidas(repo: Repositorio): string[] {
  const existentes = duvidasDoPrd(repo.prd)
  return repo.modulos.flatMap((modulo) =>
    itensDePendencias(modulo).flatMap((item) => {
      const duvida = DESTINO.exec(item)?.[2]
      return duvida && !existentes.has(duvida)
        ? [`${modulo.nome}: [cliente ${duvida}] não está na seção 10 do PRD`]
        : []
    }),
  )
}

/** Ids do "Backlog pós-entrega" de `docs/pendencias.md`: tasks que nasceram da triagem, fora de `specs/`. */
function idsDoBacklog(pendencias: string): Set<string> {
  return new Set(
    [...secao(pendencias, /^## Backlog pós-entrega/).matchAll(/^### (T-\d{4})\b/gm)].map(
      (m) => m[1]!,
    ),
  )
}

function conferirTasksCitadas(repo: Repositorio): string[] {
  const existentes = new Set([
    ...todasAsTasks(repo).map((task) => task.id),
    ...idsDoBacklog(repo.pendencias),
  ])
  return repo.modulos.flatMap((modulo) =>
    itensDePendencias(modulo).flatMap((item) => {
      const task = DESTINO.exec(item)?.[1]
      return task && !existentes.has(task)
        ? [
            `${modulo.nome}: [task ${task}] não existe nos tasks.md nem no backlog de docs/pendencias.md`,
          ]
        : []
    }),
  )
}

// ------------------------------------------------------------------------------------ testes

const repo = lerRepositorio()

describe('specs: a coerência que o conferir_specs.py conferia', () => {
  test('todo módulo tem spec.md e tasks.md, e toda spec tem requisitos REQ-NN-xx', () => {
    expect(repo.modulos.length).toBeGreaterThan(0)
    expect(conferirModulos(repo)).toEqual([])
  })

  test('todo título de task segue o padrão, com id T-NNxx em que NN é o módulo', () => {
    expect(conferirTitulosEIds(repo)).toEqual([])
  })

  test('nenhum id de task se repete', () => {
    expect(conferirIdsRepetidos(repo)).toEqual([])
  })

  test('toda task tem Requisito, Camada, Teste primeiro, Pronto quando e Arquivos', () => {
    expect(conferirCampos(repo)).toEqual([])
  })

  test('toda camada é conhecida', () => {
    expect(conferirCamadas(repo)).toEqual([])
  })

  test("'Teste primeiro' cita o arquivo de teste entre crases", () => {
    expect(conferirTestePrimeiro(repo)).toEqual([])
  })

  test('toda task cita requisito que existe na spec do módulo', () => {
    expect(conferirRequisitosCitados(repo)).toEqual([])
  })

  test('todo requisito de cada spec é atendido por ao menos uma task', () => {
    expect(conferirRequisitosAtendidos(repo)).toEqual([])
  })

  test('o comentário ordem-de-execucao do roadmap cobre cada task exatamente uma vez', () => {
    expect(/<!--\s*ordem-de-execucao:/.test(repo.roadmap)).toBe(true)
    expect(conferirOrdem(repo)).toEqual([])
  })

  test('nenhuma task depende de id inexistente nem de task posterior na ordem de execução', () => {
    expect(conferirDependencias(repo)).toEqual([])
  })

  test('todo RF e todo RNF do PRD aparece em ao menos uma spec', () => {
    expect(conferirPrd(repo)).toEqual([])
  })
})

describe('specs: a entrega está fechada (REQ-13-16)', () => {
  test(`nenhum tasks.md tem task [ ], [~] ou [!] (fora a ${TASK_DA_ENTREGA} enquanto aberta)`, () => {
    expect(conferirTasksFechadas(repo)).toEqual([])
  })

  test('toda task [x] tem a data no fim do título', () => {
    expect(conferirDatas(repo)).toEqual([])
  })

  test('todo item das seções Pendências começa com um destino', () => {
    expect(conferirDestinos(repo)).toEqual([])
  })

  test('toda dúvida [cliente Dn] está na seção 10 do PRD', () => {
    expect(duvidasDoPrd(repo.prd).size).toBeGreaterThan(0)
    expect(conferirDuvidas(repo)).toEqual([])
  })

  test('toda [task T-xxxx] das Pendências existe nos tasks.md ou no backlog pós-entrega', () => {
    expect(conferirTasksCitadas(repo)).toEqual([])
  })
})

// ------------------------------------------------------------- o verificador enxerga defeito

const TASKS_OK = `# Tasks

### [x] T-9901 · Primeira · 2026-12-01

- **Requisito:** REQ-99-01
- **Camada:** domínio
- **Teste primeiro:** \`x.spec.ts\`
- **Pronto quando:** passa.
- **Arquivos:** \`x.ts\`

### [x] T-9902 · Segunda — 2026-12-01

- **Requisito:** REQ-99-02
- **Camada:** ui
- **Teste primeiro:** \`y.spec.ts\`
- **Pronto quando:** passa.
- **Arquivos:** \`y.vue\`
- **Depende de:** T-9901

## Pendências

- [task T-9902] **Feita.** Resolvida na T-9902.
- [cliente D1] **Dúvida.** Depende do cliente.
- [encerrada: obsoleta] **Velha.** Não vale mais.
- [task T-1401] **Nova.** Vai para o backlog.
`

const SPEC_OK = `| REQ-99-01 | Algo. | RF-01 |\n| REQ-99-02 | Outro. | RNF-01 |\n`

function repoDeProva(
  tasks = TASKS_OK,
  extras: Partial<Omit<Repositorio, 'modulos'>> = {},
  spec = SPEC_OK,
): Repositorio {
  return {
    modulos: [{ nome: '99-prova', spec, tasks }],
    roadmap: '<!-- ordem-de-execucao: 99 -->',
    prd: '## 6.\n| RF-01 | x |\n## 7.\n| RNF-01 | y |\n## 10. Dúvidas\n| D1 | Dúvida | Afeta |\n',
    pendencias: '## Backlog pós-entrega\n\n### T-1401 · Nova\n',
    ...extras,
  }
}

const todas = [
  conferirModulos,
  conferirTitulosEIds,
  conferirIdsRepetidos,
  conferirCampos,
  conferirCamadas,
  conferirTestePrimeiro,
  conferirRequisitosCitados,
  conferirRequisitosAtendidos,
  conferirOrdem,
  conferirDependencias,
  conferirPrd,
  conferirTasksFechadas,
  conferirDatas,
  conferirDestinos,
  conferirDuvidas,
  conferirTasksCitadas,
]

describe('specs: o verificador enxerga defeito de verdade', () => {
  test('o repositório de prova, sem defeito, passa em todas as conferências', () => {
    expect(todas.flatMap((conferir) => conferir(repoDeProva()))).toEqual([])
  })

  test.each([
    [
      'id fora do módulo',
      TASKS_OK.replace('T-9901 · Primeira', 'T-9801 · Primeira'),
      conferirTitulosEIds,
      'T-9801: número não bate',
    ],
    [
      'título fora do padrão',
      TASKS_OK.replace('### [x] T-9901 · Primeira', '### T-9901 Primeira'),
      conferirTitulosEIds,
      'título de task fora do padrão',
    ],
    [
      'id repetido',
      TASKS_OK.replace('T-9902 · Segunda', 'T-9901 · Segunda'),
      conferirIdsRepetidos,
      'T-9901: id repetido',
    ],
    [
      'campo faltando',
      TASKS_OK.replace(
        '- **Pronto quando:** passa.\n- **Arquivos:** `x.ts`',
        '- **Arquivos:** `x.ts`',
      ),
      conferirCampos,
      "T-9901: falta o campo 'Pronto quando'",
    ],
    [
      'camada desconhecida',
      TASKS_OK.replace('**Camada:** domínio', '**Camada:** banco'),
      conferirCamadas,
      "camada desconhecida 'banco'",
    ],
    [
      'Teste primeiro sem arquivo',
      TASKS_OK.replace('`x.spec.ts`', 'um teste'),
      conferirTestePrimeiro,
      "T-9901: 'Teste primeiro' sem",
    ],
    [
      'requisito inexistente',
      TASKS_OK.replace('REQ-99-02\n', 'REQ-99-02, REQ-99-07\n'),
      conferirRequisitosCitados,
      'cita REQ-99-07',
    ],
    [
      'requisito sem task',
      TASKS_OK.replace('**Requisito:** REQ-99-02', '**Requisito:** REQ-99-01'),
      conferirRequisitosAtendidos,
      'REQ-99-02 sem task',
    ],
    [
      'dependência inexistente',
      TASKS_OK.replace('**Depende de:** T-9901', '**Depende de:** T-9909'),
      conferirDependencias,
      'depende de T-9909, que não existe',
    ],
    [
      'dependência posterior',
      TASKS_OK.replace('`x.ts`\n', '`x.ts`\n- **Depende de:** T-9902\n'),
      conferirDependencias,
      'T-9901: depende de T-9902, que vem depois',
    ],
    [
      'task aberta',
      TASKS_OK.replace('[x] T-9902 · Segunda — 2026-12-01', '[ ] T-9902 · Segunda'),
      conferirTasksFechadas,
      'T-9902: está [ ]',
    ],
    [
      'task em andamento',
      TASKS_OK.replace('[x] T-9902 · Segunda — 2026-12-01', '[~] T-9902 · Segunda'),
      conferirTasksFechadas,
      'T-9902: está [~]',
    ],
    [
      'task bloqueada',
      TASKS_OK.replace('[x] T-9902 · Segunda — 2026-12-01', '[!] T-9902 · Segunda'),
      conferirTasksFechadas,
      'T-9902: está [!]',
    ],
    [
      'task fechada sem data',
      TASKS_OK.replace(' · 2026-12-01', ''),
      conferirDatas,
      'T-9901: [x] sem data',
    ],
    [
      'pendência sem destino',
      TASKS_OK.replace('- [encerrada: obsoleta] **Velha.**', '- **Velha.**'),
      conferirDestinos,
      'pendência sem destino: - **Velha.**',
    ],
    [
      'destino inventado',
      TASKS_OK.replace('[encerrada: obsoleta]', '[depois]'),
      conferirDestinos,
      'pendência sem destino',
    ],
    [
      'dúvida fora do PRD',
      TASKS_OK.replace('[cliente D1]', '[cliente D99]'),
      conferirDuvidas,
      '[cliente D99] não está na seção 10',
    ],
    [
      'task citada que não existe',
      TASKS_OK.replace('[task T-1401]', '[task T-1499]'),
      conferirTasksCitadas,
      '[task T-1499] não existe',
    ],
  ])('reprova %s', (_nome, tasks, conferir, mensagem) => {
    const erros = conferir(repoDeProva(tasks))
    expect(erros.join('\n')).toContain(mensagem)
  })

  test('a própria T-1316 aberta não reprova, mas bloqueada reprova', () => {
    const comEntrega = (estado: string) =>
      repoDeProva(
        TASKS_OK.replace(
          '[x] T-9902 · Segunda — 2026-12-01',
          `[${estado}] ${TASK_DA_ENTREGA} · Entrega`,
        ),
      )
    expect(conferirTasksFechadas(comEntrega(' '))).toEqual([])
    expect(conferirTasksFechadas(comEntrega('~'))).toEqual([])
    expect(conferirTasksFechadas(comEntrega('!'))).toEqual([
      `${TASK_DA_ENTREGA}: está [!] em 99-prova/tasks.md`,
    ])
  })

  test('reprova módulo sem tasks.md e spec sem requisitos', () => {
    expect(conferirModulos(repoDeProva(''))).toEqual(['99-prova: falta spec.md ou tasks.md'])
    expect(conferirModulos(repoDeProva(TASKS_OK, {}, '| Nada | aqui |\n'))).toEqual([
      '99-prova: spec sem requisitos REQ-99-xx',
    ])
  })

  test('reprova a ordem de execução que esquece um trecho ou tem trecho inválido', () => {
    expect(
      conferirOrdem(
        repoDeProva(TASKS_OK, { roadmap: '<!-- ordem-de-execucao: 99:T-9901..T-9901 -->' }),
      ),
    ).toEqual(['roadmap: a ordem de execução não cobre cada task exatamente uma vez (1 de 2)'])
    expect(
      conferirOrdem(repoDeProva(TASKS_OK, { roadmap: '<!-- ordem-de-execucao: 99, módulo -->' })),
    ).toContain('roadmap: trecho de ordem inválido: módulo')
  })

  test('a ordem do roadmap vale para as dependências, não a numérica', () => {
    // T-9902 vem antes da T-9901 na ordem do roadmap; a T-9902 depende da T-9901, então reprova.
    const roadmap = '<!-- ordem-de-execucao: 99:T-9902..T-9902, 99:T-9901..T-9901 -->'
    expect(conferirDependencias(repoDeProva(TASKS_OK, { roadmap }))).toEqual([
      'T-9902: depende de T-9901, que vem depois na ordem de execução',
    ])
  })

  test('reprova RF e RNF do PRD que nenhuma spec cita', () => {
    const prd =
      '| RF-01 | x |\n| RF-02 | x |\n| RNF-01 | y |\n| RNF-09 | y |\n## 10.\n| D1 | d | a |\n'
    expect(conferirPrd(repoDeProva(TASKS_OK, { prd }))).toEqual([
      'PRD: RF-02 não aparece em nenhuma spec',
      'PRD: RNF-09 não aparece em nenhuma spec',
    ])
  })

  test('uma dúvida fora da seção 10 do PRD não conta como dúvida', () => {
    const prd =
      '## 9. Premissas\n| D1 | não é aqui | x |\n## 10. Dúvidas\n| D2 | d | a |\n| RF-01 | x |\n| RNF-01 | y |\n'
    expect(conferirDuvidas(repoDeProva(TASKS_OK, { prd }))).toEqual([
      '99-prova: [cliente D1] não está na seção 10 do PRD',
    ])
  })
})
