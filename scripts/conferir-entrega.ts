// T-1315 · CA-13-12: roda as provas da entrega e imprime o checklist dos seis critérios da seção 8
// do PRD (docs/entrega.md). Dentro do contêiner: bin/pnpm entrega:conferir
import { spawnSync } from 'node:child_process'

const provas = {
  lint: ['run', 'lint'],
  marca: ['run', 'lint:marca'],
  tipos: ['run', 'typecheck'],
  cobertura: ['run', 'test:cobertura'],
  specs: ['exec', 'vitest', 'run', '--project', 'unidade', 'tests/infra/specs.spec.ts'],
  contrato: ['exec', 'vitest', 'run', '--project', 'unidade', 'tests/contract'],
  documentacao: [
    'exec',
    'vitest',
    'run',
    '--project',
    'unidade',
    'tests/infra/documentacao.spec.ts',
  ],
  e2e: ['run', 'test:e2e'],
  backendExterno: ['run', 'test:e2e:backend-externo'],
} as const

type Prova = keyof typeof provas

const resultado = new Map<Prova, boolean>()
for (const [nome, argumentos] of Object.entries(provas) as Array<[Prova, readonly string[]]>) {
  console.log(`\n== ${nome}: pnpm ${argumentos.join(' ')}`)
  resultado.set(nome, spawnSync('pnpm', [...argumentos], { stdio: 'inherit' }).status === 0)
}

const criterios: ReadonlyArray<[string, readonly Prova[]]> = [
  ['1. Telas do escopo passam nos e2e (1440 px e 390 px)', ['e2e']],
  ['2. Toda task concluída, nenhuma sem teste', ['specs']],
  [
    '3. pnpm test e pnpm test:e2e passam com o mock',
    ['lint', 'marca', 'tipos', 'cobertura', 'e2e'],
  ],
  ['4. Todo endpoint tem fixture que valida no schema', ['contrato']],
  ['5. Backend falso em outra URL, sem alterar código', ['backendExterno']],
  ['6. A documentação reflete o código', ['documentacao']],
]

console.log('\nChecklist da entrega (docs/entrega.md)')
let tudo = true
for (const [criterio, exigidas] of criterios) {
  const falhas = exigidas.filter((prova) => !resultado.get(prova))
  tudo &&= falhas.length === 0
  console.log(
    falhas.length === 0 ? `[ok]    ${criterio}` : `[FALHA] ${criterio} (${falhas.join(', ')})`,
  )
}
process.exit(tudo ? 0 : 1)
