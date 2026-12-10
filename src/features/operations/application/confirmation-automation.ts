import { advanceConfirmation } from '../domain/confirmation'
import { formatMoment, type Service, type Workspace } from '../domain/operations'

/** Hora de la demo: reloj real más el desplazamiento de «Simular paso del tiempo». */
export const demoNow = (workspace: Workspace, real = Date.now()) => real + workspace.clockOffsetMs

/**
 * Aplica los avisos y la denegación automática vencidos. Es una función pura sobre datos
 * guardados: se ejecuta al abrir la app, al volver a la pestaña y periódicamente, pero el
 * resultado solo depende de las marcas de tiempo persistidas, no de temporizadores.
 */
export function runAutomations(workspace: Workspace, now: number): Workspace {
  let changed = false
  const services = workspace.services.map((service): Service => {
    const confirmation = service.confirmation
    if (!confirmation || confirmation.status !== 'pending') return service
    const next = advanceConfirmation(confirmation, now)
    if (next === confirmation) return service
    changed = true
    if (next.status !== 'denied') return { ...service, confirmation: next }
    return {
      ...service,
      stage: 'denied',
      confirmation: next,
      events: [
        {
          title: 'Denegado automáticamente: sin confirmación en 7 días',
          date: formatMoment(next.resolvedAt ?? now),
        },
        ...service.events,
      ],
    }
  })
  return changed ? { ...workspace, services } : workspace
}
