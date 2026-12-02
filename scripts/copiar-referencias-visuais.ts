// T-1310 · REQ-13-09: copia do protótipo as capturas usadas na regressão visual.
//
//   docker compose -f compose.yaml -f compose.discovery.yaml run --rm app pnpm visual:referencias
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { PAGINAS_VISUAIS, TAMANHOS } from '../tests/visual/_paginas.ts'

const ORIGEM = process.env.CAPTURAS_DIR ?? '/discovery/entregaveis/alta-fidelidade'
const DESTINO = 'tests/visual/referencia'

if (!existsSync(ORIGEM)) {
  console.error(
    `Capturas do protótipo não encontradas em ${ORIGEM} (use o compose.discovery.yaml).`,
  )
  process.exit(1)
}
mkdirSync(DESTINO, { recursive: true })
for (const { captura } of PAGINAS_VISUAIS) {
  for (const tamanho of TAMANHOS) {
    const nome = `${captura}-${tamanho}.png`
    copyFileSync(join(ORIGEM, nome), join(DESTINO, nome))
    console.log(nome)
  }
}
