#!/usr/bin/env sh
# T-1309 · REQ-13-07 (RNF-03): o Lighthouse em modo aviso, contra o build de produção com o mock
# interno (lighthouserc.json: Home, listagem, produto, blog e artigo; celular, 4G simulado, 3 execuções). Roda
# dentro do contêiner do projeto (bin/pnpm lighthouse), com o Chromium do Playwright da imagem.
# Os relatórios ficam em .lighthouseci/. O orçamento é `warn`: só reprova se não conseguir rodar.
set -eu
cd "$(dirname "$0")/.."

[ -f .output/server/index.mjs ] || pnpm run build

CHROME_PATH="$(node -e "import('@playwright/test').then((m) => console.log(m.chromium.executablePath()))")"
export CHROME_PATH

exec pnpm exec lhci autorun
