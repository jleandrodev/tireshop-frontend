import type { EventoDeMedicao, Medidor } from '../../domain/medicao'

/** Guarda o que foi medido, para o teste conferir. */
export function criarMedidorFalso(): Medidor & { eventos: EventoDeMedicao[] } {
  const eventos: EventoDeMedicao[] = []
  return { eventos, registrar: (evento) => void eventos.push(evento) }
}
