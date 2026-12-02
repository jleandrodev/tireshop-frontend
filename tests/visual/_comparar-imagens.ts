import type { Page } from '@playwright/test'

// T-1310: comparação de duas capturas, feita no próprio Chromium (canvas), sem dependência nova.
// As linhas de pixels das duas imagens são alinhadas (um bloco que ficou alguns pixels mais alto não
// condena a página inteira abaixo dele); linha que sobra sem par, e o que difere dentro do par, conta
// como pixel diferente.

export type Retangulo = { x: number; y: number; largura: number; altura: number }

export type Comparacao = {
  /** Fração de pixels diferentes (0 a 1), sobre a maior das duas alturas. */
  diferenca: number
  /** PNG (base64) da captura atual com as faixas diferentes pintadas. */
  mapa: string
}

export async function compararImagens(
  page: Page,
  referencia: Buffer,
  atual: Buffer,
  mascaras: readonly Retangulo[],
): Promise<Comparacao> {
  const tela = await page.context().newPage()
  try {
    return await tela.evaluate(
      async ({ referencia, atual, mascaras }) => {
        const TOLERANCIA_DE_CANAL = 40
        const BANDA = 160 // linhas em volta da diagonal em que o par é procurado
        const AMOSTRA = 4 // um pixel em cada 4 na horizontal

        async function ler(base64: string) {
          const img = new Image()
          img.src = `data:image/png;base64,${base64}`
          await img.decode()
          const canvas = document.createElement('canvas')
          canvas.width = img.width
          canvas.height = img.height
          const ctx = canvas.getContext('2d', { willReadFrequently: true })!
          ctx.drawImage(img, 0, 0)
          return { canvas, ctx, largura: img.width, altura: img.height }
        }
        const a = await ler(referencia)
        const b = await ler(atual)
        for (const m of mascaras) {
          b.ctx.fillStyle = '#808080'
          b.ctx.fillRect(m.x, m.y, m.largura, m.altura)
        }
        const largura = Math.max(a.largura, b.largura)
        const dadosA = a.ctx.getImageData(0, 0, a.largura, a.altura).data
        const dadosB = b.ctx.getImageData(0, 0, b.largura, b.altura).data
        const amostras = Math.ceil(largura / AMOSTRA)
        const mascarada = new Uint8Array(amostras * b.altura)
        for (const m of mascaras) {
          for (let y = Math.max(0, m.y); y < Math.min(b.altura, m.y + m.altura); y++) {
            for (let k = Math.ceil(m.x / AMOSTRA); k * AMOSTRA < m.x + m.largura; k++) {
              if (k >= 0 && k < amostras) mascarada[y * amostras + k] = 1
            }
          }
        }

        // Amostras diferentes entre a linha `i` da referência e a linha `j` da atual.
        function diferentes(i: number, j: number): number {
          let total = 0
          for (let k = 0; k < amostras; k++) {
            if (mascarada[j * amostras + k]) continue
            const pa = (i * a.largura + k * AMOSTRA) * 4
            const pb = (j * b.largura + k * AMOSTRA) * 4
            if (
              Math.abs(dadosA[pa]! - dadosB[pb]!) > TOLERANCIA_DE_CANAL ||
              Math.abs(dadosA[pa + 1]! - dadosB[pb + 1]!) > TOLERANCIA_DE_CANAL ||
              Math.abs(dadosA[pa + 2]! - dadosB[pb + 2]!) > TOLERANCIA_DE_CANAL
            )
              total++
          }
          return total
        }

        // Alinhamento global das linhas, por programação dinâmica numa banda em volta da diagonal
        // (alargada pela diferença de altura). Linha sem par custa a linha inteira.
        const folga = BANDA + Math.min(Math.abs(a.altura - b.altura), 600)
        const colunas = 2 * folga + 1
        const inclinacao = b.altura / a.altura
        const inicio = (i: number) => Math.round(i * inclinacao) - folga
        const custo = new Float64Array((a.altura + 1) * colunas).fill(Infinity)
        const passo = new Uint8Array((a.altura + 1) * colunas)
        const ler2 = (i: number, j: number) => {
          const c = j - inicio(i)
          return j < 0 || c < 0 || c >= colunas ? Infinity : custo[i * colunas + c]!
        }
        for (let i = 0; i <= a.altura; i++) {
          const de = Math.max(0, inicio(i))
          const ate = Math.min(b.altura, inicio(i) + colunas - 1)
          for (let j = de; j <= ate; j++) {
            let melhor = i === 0 && j === 0 ? 0 : Infinity
            let veio = 0
            if (i > 0 && ler2(i - 1, j) + amostras < melhor) {
              melhor = ler2(i - 1, j) + amostras
              veio = 1
            }
            if (j > 0 && ler2(i, j - 1) + amostras < melhor) {
              melhor = ler2(i, j - 1) + amostras
              veio = 2
            }
            if (i > 0 && j > 0 && ler2(i - 1, j - 1) < melhor) {
              const par = ler2(i - 1, j - 1) + diferentes(i - 1, j - 1)
              if (par < melhor) {
                melhor = par
                veio = 3
              }
            }
            const c = i * colunas + (j - inicio(i))
            custo[c] = melhor
            passo[c] = veio
          }
        }

        b.ctx.fillStyle = 'rgba(255, 0, 200, 0.35)'
        let i = a.altura
        let j = b.altura
        while (i > 0 || j > 0) {
          const veio = passo[i * colunas + (j - inicio(i))]
          if (veio === 3) {
            if (ler2(i, j) - ler2(i - 1, j - 1) > amostras * 0.05)
              b.ctx.fillRect(0, j - 1, largura, 1)
            i--
            j--
          } else if (veio === 1) i--
          else if (veio === 2) {
            b.ctx.fillRect(0, j - 1, largura, 1)
            j--
          } else break
        }

        return {
          diferenca: Math.min(
            1,
            ler2(a.altura, b.altura) / (amostras * Math.max(a.altura, b.altura)),
          ),
          mapa: b.canvas.toDataURL('image/png').split(',')[1]!,
        }
      },
      {
        referencia: referencia.toString('base64'),
        atual: atual.toString('base64'),
        mascaras: [...mascaras],
      },
    )
  } finally {
    await tela.close()
  }
}
