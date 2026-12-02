<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue'
import type { Giro360 as GiroDoDominio } from '../../domain/giro-360'

// T-0418 · REQ-04-03 (RT45): o giro que o cliente controla — arraste com o ponteiro (1 quadro a
// cada 14 px) e setas do teclado (1 quadro por toque), com volta nos dois sentidos. Toda a conta
// de quadro é do `Giro360` do domínio; aqui só os eventos. Nenhum temporizador: o giro não anda
// sozinho. O servidor manda só o primeiro quadro; no navegador, ao montar, todos os quadros são
// pré-carregados (`new Image()`), para o arraste não piscar. A imagem tem largura e altura fixas
// (sem salto de layout ao trocar de quadro).
const props = defineProps<{ giro: GiroDoDominio; nome: string; oculto?: boolean }>()

const estado = shallowRef(props.giro)
const arraste = ref<{ x: number; inicio: number } | null>(null)

function aoTeclar(evento: KeyboardEvent): void {
  if (evento.key === 'ArrowRight') estado.value = estado.value.avancar()
  else if (evento.key === 'ArrowLeft') estado.value = estado.value.recuar()
  else return
  evento.preventDefault()
}

function aoApertar(evento: PointerEvent): void {
  arraste.value = { x: evento.clientX, inicio: estado.value.atual }
  const alvo = evento.currentTarget as HTMLElement | null
  alvo?.setPointerCapture?.(evento.pointerId)
}

function aoMover(evento: PointerEvent): void {
  if (!arraste.value) return
  const quadro = estado.value.quadroPorArraste(
    arraste.value.inicio,
    evento.clientX - arraste.value.x,
  )
  if (quadro !== estado.value.atual) estado.value = estado.value.irPara(quadro)
}

function aoSoltar(): void {
  arraste.value = null
}

onMounted(() => {
  for (const quadro of props.giro.quadros) {
    const imagem = new Image()
    imagem.src = quadro
  }
})
</script>

<template>
  <div
    class="ts-galeria__360"
    :class="{ 'ts-galeria__360--oculta': oculto }"
    tabindex="0"
    role="img"
    :aria-label="`Foto em 360 graus do ${nome}: arraste para girar`"
    @keydown="aoTeclar"
    @pointerdown="aoApertar"
    @pointermove="aoMover"
    @pointerup="aoSoltar"
    @pointercancel="aoSoltar"
  >
    <img
      :src="estado.quadroAtual"
      :width="estado.largura"
      :height="estado.altura"
      alt=""
      fetchpriority="high"
      draggable="false"
    />
    <span class="ts-galeria__dica"><Icone nome="rotate-3d" />Arraste para girar</span>
  </div>
</template>
