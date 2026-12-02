// T-1313: escreve o resumo de cobertura por contexto (Markdown), para o sumário do job do CI.
import { readFileSync } from 'node:fs'
import { CAMADAS_COBERTAS, CONTEXTOS } from './cobertura-contextos.ts'

type Metrica = { total: number; covered: number }
type Resumo = Record<string, Record<'lines' | 'functions' | 'branches', Metrica>>

const resumo = JSON.parse(readFileSync('coverage/coverage-summary.json', 'utf8')) as Resumo
const metricas = ['lines', 'functions', 'branches'] as const

console.log('| Contexto | Camada | Linhas | Funções | Ramos |')
console.log('|---|---|---|---|---|')
for (const contexto of CONTEXTOS) {
  for (const camada of CAMADAS_COBERTAS) {
    const arquivos = Object.entries(resumo).filter(([caminho]) =>
      caminho.includes(`/layers/${contexto}/${camada}/`),
    )
    if (arquivos.length === 0) continue
    const celulas = metricas.map((metrica) => {
      const total = arquivos.reduce((soma, [, dados]) => soma + dados[metrica].total, 0)
      const coberto = arquivos.reduce((soma, [, dados]) => soma + dados[metrica].covered, 0)
      return total === 0 ? '100%' : `${((coberto / total) * 100).toFixed(1)}%`
    })
    console.log(`| ${contexto} | ${camada} | ${celulas.join(' | ')} |`)
  }
}
