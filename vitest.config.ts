import { fileURLToPath } from 'node:url'
import { defineVitestProject } from '@nuxt/test-utils/config'
import { defineConfig } from 'vitest/config'
import { FORA_DA_COBERTURA, limitesPorContexto } from './scripts/cobertura-contextos.ts'

// T-0201: `#layers/shared` é o alias que o próprio Nuxt gera (um por layer, em `.nuxt/tsconfig.
// *.json`) para o import cruzado de contexto (docs/architecture.md, A5) — só o TypeScript sabe
// dele; o projeto "unidade" roda sem o Nuxt, então precisa do alias de novo, para resolver em
// tempo de execução. Cresce um item por contexto de onde outro contexto importar **valor** (não
// `import type`: o tipo é apagado antes da resolução de módulo, não precisa de alias — achado na
// T-0601). T-0602: `adicionar-ao-carrinho.ts` importa `podeComprar` (função) do Catálogo.
const ALIAS_LAYERS_SHARED = {
  '#layers/shared': fileURLToPath(new URL('./layers/shared', import.meta.url)),
  '#layers/catalogo': fileURLToPath(new URL('./layers/catalogo', import.meta.url)),
  '#layers/conta': fileURLToPath(new URL('./layers/conta', import.meta.url)),
  // T-1602: o Blog reaproveita valores de Conteúdo, Avaliações e Relacionamento.
  '#layers/conteudo': fileURLToPath(new URL('./layers/conteudo', import.meta.url)),
  '#layers/avaliacoes': fileURLToPath(new URL('./layers/avaliacoes', import.meta.url)),
  '#layers/relacionamento': fileURLToPath(new URL('./layers/relacionamento', import.meta.url)),
  '#layers/blog': fileURLToPath(new URL('./layers/blog', import.meta.url)),
}

// Dois projetos (T-0003): "unidade" roda em node, sem carregar o Nuxt — domínio, aplicação e os
// testes de infra; "nuxt" roda com o ambiente do Nuxt, para componente Vue (`layers/*/ui/*.spec.ts`,
// desde a T-0109) e para composable que precisa do contexto do Nuxt (`use-*.spec.ts`, desde a
// T-0118, ex.: `useRuntimeConfig`, `useRequestEvent`). Mesmo um `.spec.ts` sem DOM dentro de `ui/`
// (ex.: sprite.spec.ts) roda no projeto "nuxt": a pasta (ou o nome `use-*`) decide o projeto, não
// o conteúdo do arquivo.
//
// A cobertura mede layers/**: 90% de linhas, funções e ramos em domain/ e application/ de cada
// contexto, com limite por contexto (REQ-13-13; a lista está em scripts/cobertura-contextos.ts).
export default defineConfig({
  resolve: { alias: ALIAS_LAYERS_SHARED },
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary'],
      include: ['layers/**/*.ts'],
      exclude: FORA_DA_COBERTURA,
      thresholds: limitesPorContexto(),
    },
    projects: [
      {
        test: {
          name: 'unidade',
          environment: 'node',
          include: [
            'layers/**/*.spec.ts',
            'tests/infra/**/*.spec.ts',
            'tests/contract/**/*.spec.ts',
            'scripts/**/*.spec.ts',
            'server/**/*.spec.ts',
          ],
          exclude: ['layers/*/ui/**/*.spec.ts', 'layers/**/use-*.spec.ts'],
          // Vários arquivos de tests/infra/ escrevem fixture no próprio repositório e rodam
          // `pnpm lint`/`pnpm format:check` contra ele (T-0002, T-0004). Em paralelo, um arquivo
          // pegaria a fixture do outro. Sequencial aqui, mas só neste projeto.
          fileParallelism: false,
        },
      },
      await defineVitestProject({
        test: {
          name: 'nuxt',
          include: [
            'tests/nuxt/**/*.spec.ts',
            'layers/*/ui/**/*.spec.ts',
            'layers/**/use-*.spec.ts',
          ],
        },
      }),
    ],
  },
})
