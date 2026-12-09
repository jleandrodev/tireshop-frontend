// T-1802 · REQ-18-05 (docs/domain/blog.md): o comentário e o nome de uma avaliação não levam link.
// Função pura e sem import: o mock do servidor usa a mesma regra do domínio.
const ENDERECO = /\b(?:https?|ftp):\/\/|\bwww\./i
// Domínio solto ("algo.com", "algo.com.br", "bit.ly/x"): só as terminações mais usadas, para não
// recusar "Gostei.Recomendo" nem "R$ 1.200".
const TERMINACOES =
  'com|net|org|edu|gov|info|biz|br|io|co|me|app|dev|shop|store|online|site|xyz|top|club|link|click|ly|gl|tk|ru|cn|pt|ar|us|uk'
const DOMINIO_SOLTO = new RegExp(
  `(?:^|[^\\p{L}\\p{N}])[\\p{L}\\p{N}-]+(?:\\.[\\p{L}\\p{N}-]+)*\\.(?:${TERMINACOES})(?![\\p{L}\\p{N}])`,
  'iu',
)

export const MENSAGEM_NOME_COM_LINK = 'Não use endereço de site no nome.'
export const MENSAGEM_COMENTARIO_COM_LINK =
  'Não é possível enviar links no comentário. Tire o endereço do site e envie de novo.'
export const MENSAGEM_ENVIO_RAPIDO = 'Falta um instante: espere alguns segundos e envie de novo.'

export function temLink(texto: string): boolean {
  return ENDERECO.test(texto) || DOMINIO_SOLTO.test(texto)
}

// T-1802 · REQ-18-05: a proteção contra robô sem serviço externo. O leitor leva alguns segundos
// para preencher; um robô envia na hora.
export const TEMPO_MINIMO_DE_ENVIO_MS = 3000

/** Quantos milissegundos faltam para o envio ser aceito (0: já pode). */
export function faltaParaEnviar(renderizadoEm: number, agora: number): number {
  return Math.max(0, renderizadoEm + TEMPO_MINIMO_DE_ENVIO_MS - agora)
}
