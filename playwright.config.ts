import { execSync } from 'node:child_process'
import { defineConfig, devices } from '@playwright/test'

const estaNoCI = Boolean(process.env.CI)

// T-1312 · REQ-13-11 (ADR 0003, critério 5 do PRD): `pnpm test:e2e:backend-externo` roda os
// MESMOS arquivos de tests/e2e/ com a API em outra origem. Dois processos: o backend falso na porta
// 4010 (o próprio build de produção, `.output`, servindo só o `/api/mock`, com CORS para a
// aplicação) e a aplicação na 3000 com `NUXT_PUBLIC_API_BASE` apontando para ele — o mock interno
// dela fica desligado. Nenhum arquivo de código muda: só variáveis de ambiente.
const backendExterno = process.env.E2E_BACKEND_EXTERNO === '1'
const BACKEND_FALSO = 'http://localhost:4010'
const API_EXTERNA = `${BACKEND_FALSO}/api/mock`
if (backendExterno) {
  // Os testes que chamam a API direto (preparar o carrinho…) leem daqui (tests/e2e/_api.ts); e o
  // estado do git antes da execução, para provar que nada mudou depois (troca-de-backend.spec.ts).
  process.env.E2E_API_BASE = API_EXTERNA
  process.env.E2E_GIT_STATUS_INICIAL ??= execSync('git status --porcelain', { encoding: 'utf8' })
}

// Os testes de ponta a ponta rodam contra o servidor de desenvolvimento, dentro do contêiner
// do projeto (ADR 0014): bin/pnpm test:e2e
export default defineConfig({
  // T-1310: `pnpm test:visual` (VISUAL=1) roda a regressão visual, fora do `pnpm test:e2e`.
  testDir: process.env.VISUAL === '1' ? './tests/visual' : './tests/e2e',
  // T-0120: esquenta a página de prova do kernel antes dos workers em paralelo (ver o
  // comentário em _global-setup.ts — cold start concorrido atrasava até teste de outro arquivo).
  globalSetup: './tests/e2e/_global-setup.ts',
  fullyParallel: true,
  forbidOnly: estaNoCI,
  // Teste instável se corrige; não se repete para esconder (ADR 0014).
  retries: 0,
  reporter: estaNoCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
    // T-1431: o mapa vem direto nas páginas de loja e no hub. Os testes não saem para o Google (a
    // suíte não depende da rede, e o mapa de verdade nunca deixa a rede ociosa): o nome não
    // resolve; o `iframe` e o pedido continuam existindo para as asserções.
    launchOptions: { args: ['--host-resolver-rules=MAP www.google.com ~NOTFOUND'] },
  },
  // T-0010 (REQ-00-09): os dois tamanhos do protótipo. "computador" e "celular" (não
  // "desktop"/"mobile"): o resto do projeto está em português.
  projects: [
    {
      name: 'computador',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'celular',
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: backendExterno
    ? [
        {
          // O build é feito antes, pelo script (o `nuxt dev` e o `nuxt build` disputariam .nuxt/).
          command: 'node .output/server/index.mjs',
          url: `${API_EXTERNA}/navegacao`,
          env: { PORT: '4010', NITRO_PORT: '4010', MOCK_CORS_ORIGENS: 'http://localhost:3000' },
          reuseExistingServer: false,
          timeout: 60_000,
        },
        {
          command: 'pnpm dev',
          url: 'http://localhost:3000',
          env: { NUXT_PUBLIC_API_BASE: API_EXTERNA },
          reuseExistingServer: false,
          timeout: 120_000,
        },
      ]
    : {
        // T-1308: `pnpm test:e2e:producao` mede o CLS contra o build (E2E_PRODUCAO=1).
        command: process.env.E2E_PRODUCAO === '1' ? 'node .output/server/index.mjs' : 'pnpm dev',
        url: 'http://localhost:3000',
        reuseExistingServer: !estaNoCI,
        timeout: 120_000,
      },
})
