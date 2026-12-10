import {
  HOUR,
  advanceConfirmation,
  requestConfirmation,
  resolveConfirmation,
  type Confirmation,
} from '../domain/confirmation'

/** Confirmación solicitada hace `hoursAgo` horas, con los avisos que ya habrían salido. */
export const pendingSince = (now: number, hoursAgo: number): Confirmation =>
  advanceConfirmation(requestConfirmation(now - hoursAgo * HOUR), now)

/** Confirmación solicitada hace `hoursAgo` horas y confirmada `afterHours` horas después. */
export function confirmedAfter(now: number, hoursAgo: number, afterHours: number): Confirmation {
  const start = now - hoursAgo * HOUR
  const at = start + afterHours * HOUR
  return resolveConfirmation(advanceConfirmation(requestConfirmation(start), at), 'confirmed', at)
}
