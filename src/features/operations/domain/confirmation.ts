/**
 * Plazos de confirmación de un presupuesto enviado. Todo se calcula desde `requestedAt`
 * (momento en que se solicita la confirmación) y se guarda como marcas de tiempo absolutas,
 * de modo que recargar la página nunca reinicia los plazos.
 */
export const HOUR = 3_600_000
export const DAY = 24 * HOUR

export type StepKind = 'reminder1' | 'reminder2' | 'expiry'
export type StepState = 'scheduled' | 'done' | 'cancelled'
export type ConfirmationStatus = 'pending' | 'confirmed' | 'denied'
export type ConfirmationStep = { kind: StepKind; dueAt: number; state: StepState; doneAt?: number }
export type Confirmation = {
  requestedAt: number
  status: ConfirmationStatus
  resolvedAt?: number
  resolvedBy?: 'manual' | 'automatic'
  steps: ConfirmationStep[]
}

export const stepPlan: { kind: StepKind; afterMs: number; label: string; offset: string }[] = [
  { kind: 'reminder1', afterMs: DAY, label: 'Primer recordatorio', offset: '24 horas' },
  { kind: 'reminder2', afterMs: 2 * DAY, label: 'Segundo recordatorio', offset: '48 horas' },
  { kind: 'expiry', afterMs: 7 * DAY, label: 'Denegación automática', offset: '7 días' },
]
export const stepLabel = (kind: StepKind) => stepPlan.find((p) => p.kind === kind)?.label ?? kind

export const statusLabels: Record<ConfirmationStatus, string> = {
  pending: 'Pendiente de confirmación',
  confirmed: 'Confirmada',
  denied: 'Denegada',
}

export function requestConfirmation(now: number): Confirmation {
  return {
    requestedAt: now,
    status: 'pending',
    steps: stepPlan.map((p) => ({ kind: p.kind, dueAt: now + p.afterMs, state: 'scheduled' })),
  }
}

/** Confirma o deniega manualmente. Nunca sobrescribe una resolución anterior. */
export function resolveConfirmation(
  confirmation: Confirmation,
  status: 'confirmed' | 'denied',
  now: number,
): Confirmation {
  if (confirmation.status !== 'pending')
    throw new Error('Esta confirmación ya está resuelta y no se puede modificar.')
  return {
    ...confirmation,
    status,
    resolvedAt: now,
    resolvedBy: 'manual',
    steps: confirmation.steps.map((s) =>
      s.state === 'scheduled' ? { ...s, state: 'cancelled' } : s,
    ),
  }
}

/**
 * Ejecuta los pasos vencidos en orden, una sola vez cada uno (idempotente: no duplica avisos).
 * Un paso atrasado se anota con su hora programada, como haría una tarea en servidor.
 * Devuelve la misma referencia si no hay nada que hacer.
 */
export function advanceConfirmation(confirmation: Confirmation, now: number): Confirmation {
  if (confirmation.status !== 'pending') return confirmation
  let result = confirmation
  for (const step of [...confirmation.steps].sort((a, b) => a.dueAt - b.dueAt)) {
    if (result.status !== 'pending') break
    if (step.state !== 'scheduled' || step.dueAt > now) continue
    const steps = result.steps.map((s) =>
      s.kind === step.kind ? { ...s, state: 'done' as const, doneAt: step.dueAt } : s,
    )
    result =
      step.kind === 'expiry'
        ? {
            ...result,
            steps,
            status: 'denied',
            resolvedAt: step.dueAt,
            resolvedBy: 'automatic',
          }
        : { ...result, steps }
  }
  return result
}

export const deadlineOf = (c: Confirmation) =>
  c.steps.find((s) => s.kind === 'expiry')?.dueAt ?? c.requestedAt + 7 * DAY

export type HistoryKind = 'requested' | StepKind | 'confirmed' | 'denied'
export type HistoryEntry = {
  id: string
  at: number
  kind: HistoryKind
  state: StepState
  title: string
}

/** Historial cronológico derivado de los datos guardados: realizado, programado o cancelado. */
export function confirmationHistory(c: Confirmation): HistoryEntry[] {
  const entries: HistoryEntry[] = [
    {
      id: 'requested',
      at: c.requestedAt,
      kind: 'requested',
      state: 'done',
      title: 'Confirmación solicitada al cliente',
    },
  ]
  for (const s of c.steps) {
    const label = stepLabel(s.kind)
    entries.push({
      id: s.kind,
      at: s.state === 'done' ? (s.doneAt ?? s.dueAt) : s.dueAt,
      kind: s.kind,
      state: s.state,
      title:
        s.kind === 'expiry'
          ? s.state === 'done'
            ? 'Denegación automática por falta de respuesta'
            : s.state === 'cancelled'
              ? 'Denegación automática cancelada'
              : 'Denegación automática si no hay respuesta'
          : s.state === 'done'
            ? label + ' enviado (correo simulado)'
            : s.state === 'cancelled'
              ? label + ' cancelado'
              : label + ' programado (correo simulado)',
    })
  }
  if (c.resolvedBy === 'manual' && c.resolvedAt && c.status !== 'pending')
    entries.push({
      id: c.status,
      at: c.resolvedAt,
      kind: c.status,
      state: 'done',
      title: c.status === 'confirmed' ? 'Reserva confirmada' : 'Solicitud denegada',
    })
  return entries.sort((a, b) => a.at - b.at)
}
