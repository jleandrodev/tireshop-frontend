import { OpcoesDeMedida } from '../opcoes-de-medida'

// T-0501 (docs/testing.md, "Fábricas"): um conjunto pequeno e válido, pra testes que precisam de
// uma `OpcoesDeMedida` sem carregar o arquivo inteiro de `busca-medidas.json`.
export function umasOpcoesDeMedida(): OpcoesDeMedida {
  return OpcoesDeMedida.de({
    larguras: [195, 205, 225],
    alturasPorLargura: {
      195: [55, 65],
      205: [55, 60],
      225: [45, 50],
    },
    arosPorMedida: {
      '195/55': ['15', '16'],
      '195/65': ['15'],
      '205/55': ['16', '17'],
      '205/60': ['15'],
      '225/45': ['17', '18'],
      '225/50': ['17'],
    },
    aros: ['15', '16', '17', '18'],
  })
}
