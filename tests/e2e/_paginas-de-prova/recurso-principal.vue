<script setup lang="ts">
import { z } from 'zod'
import { useClienteHttp } from '~~/layers/shared'

// T-1301 · REQ-13-10: uma página cujo recurso principal vem da API e que, sem ele, não tem o que
// mostrar — como a Home sem `GET /home`. `?_falha=500` é repassado ao mock (a convenção dele);
// `?_contrato=quebrado` valida a resposta num schema que ela não cumpre, para provar que o
// `ErroDeContrato` (endpoint, caminho do campo) nunca chega à página de erro. Só fora de produção.
const route = useRoute()
const falha = route.query._falha
const quebrado = route.query._contrato === 'quebrado'

const schema = quebrado ? z.object({ campoQueNaoExiste: z.string() }) : z.unknown()
const resultado = await useClienteHttp().obter('/navegacao', {
  consulta: typeof falha === 'string' ? { _falha: falha } : undefined,
  schema,
})
if (!resultado.ok) {
  const erro = resultado.erro
  throw createError({
    statusCode: 500,
    statusMessage: `${erro.tipo}: ${'caminho' in erro ? erro.caminho : ''}`,
    data: erro,
  })
}
</script>

<template>
  <div class="ts-container">
    <h1>Recurso principal carregado</h1>
  </div>
</template>
