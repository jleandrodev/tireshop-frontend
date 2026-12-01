import { erroDeContrato, type ErroDoKernel } from '../../domain/erros'
import { falha, ok, type Result } from '../../domain/result'
import type { ClienteHttp, Consulta, SchemaComSafeParse } from '../cliente-http'

// T-0103 (docs/testing.md, "Portas falsas"): implementação em memória do ClienteHttp, para os
// adaptadores dos contextos testarem sem subir rede nenhuma.
// T-0216: `chamadas` guarda o que cada adaptador de fato enviou — primeiro consumidor que precisa
// conferir o corpo de um POST (os anteriores só liam, com `obter`).
// T-0309: `consulta` também — primeiro consumidor que precisa conferir os parâmetros de um GET
// (os anteriores, `navegacao`, não tinham nenhum).
export type ChamadaHttp = {
  readonly metodo: string
  readonly caminho: string
  readonly corpo: unknown
  readonly consulta?: Consulta
}

export type ClienteHttpFalso = ClienteHttp & {
  programarSucesso: (caminho: string, valor: unknown) => void
  programarFalha: (caminho: string, erro: ErroDoKernel) => void
  readonly chamadas: ChamadaHttp[]
}

export function criarClienteHttpFalso(): ClienteHttpFalso {
  const respostas = new Map<string, Result<unknown, ErroDoKernel>>()
  const chamadas: ChamadaHttp[] = []

  // T-0410: com `schema`, valida a resposta programada como o `ClienteHttp` de verdade — o
  // adaptador consegue provar que resposta fora do contrato vira `ErroDeContrato`, com o
  // endpoint e o caminho do campo.
  function resposta<T>(
    metodo: string,
    caminho: string,
    schema?: SchemaComSafeParse<T>,
  ): Result<T, ErroDoKernel> {
    const programada = respostas.get(caminho) ?? ok(undefined)
    if (!programada.ok || !schema || programada.valor === undefined) {
      return programada as Result<T, ErroDoKernel>
    }
    const validado = schema.safeParse(programada.valor)
    if (validado.success) return ok(validado.data)
    const primeiro = validado.error.issues[0]
    return falha(
      erroDeContrato(
        `${metodo} ${caminho}`,
        primeiro?.path.join('.') ?? '',
        primeiro?.message ?? 'resposta fora do contrato',
      ),
    )
  }

  return {
    chamadas,
    programarSucesso: (caminho, valor) => respostas.set(caminho, ok(valor)),
    programarFalha: (caminho, erro) => respostas.set(caminho, { ok: false, erro }),
    obter: async (caminho, opcoes) => {
      chamadas.push({ metodo: 'GET', caminho, corpo: undefined, consulta: opcoes?.consulta })
      return resposta('GET', caminho, opcoes?.schema)
    },
    enviar: async (metodo, caminho, corpo, opcoes) => {
      chamadas.push({ metodo, caminho, corpo })
      return resposta(metodo, caminho, opcoes?.schema)
    },
  }
}
