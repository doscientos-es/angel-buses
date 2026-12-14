import type { Service } from './operations'
import { shiftCalendarDay } from './traffic-calendar'

export const driverFilters = ['next', 'upcoming', 'week', 'done', 'all'] as const
export type DriverFilter = (typeof driverFilters)[number]

export const driverFilterLabels: Record<DriverFilter, string> = {
  next: 'Siguiente',
  upcoming: 'Pendientes',
  week: 'Próximos 7 días',
  done: 'Realizados',
  all: 'Todos',
}

/** Momento actual en hora de Madrid: fecha ISO y hora `HH:MM`. */
export type AgendaNow = { date: string; time: string }

export function parseDriverFilter(value: unknown): DriverFilter | undefined {
  return driverFilters.find((filter) => filter === value)
}

type PublishedServiceScope =
  | { kind: 'admin'; driverId?: string; vehicleId?: string }
  | { kind: 'driver'; ownDriverId?: string }
  | { kind: 'unavailable' }

export function visiblePublishedServices(services: Service[], scope: PublishedServiceScope) {
  if (scope.kind === 'unavailable' || (scope.kind === 'driver' && !scope.ownDriverId)) return []
  return services.filter((service) => {
    if (service.stage !== 'published') return false
    if (scope.kind === 'driver') return service.driverId === scope.ownDriverId
    return (
      (!scope.driverId || service.driverId === scope.driverId) &&
      (!scope.vehicleId || service.vehicleId === scope.vehicleId)
    )
  })
}

const start = ({ trip }: Service) => trip.date + ' ' + trip.departure

/** Un servicio sigue pendiente hasta su hora de llegada (o todo el día si llega pasada la medianoche). */
export function isPending({ trip }: Service, now: AgendaNow) {
  if (trip.date !== now.date) return trip.date > now.date
  return trip.arrival < trip.departure || trip.arrival >= now.time
}

export function driverAgenda(services: Service[], now: AgendaNow) {
  const pending = services
    .filter((s) => isPending(s, now))
    .sort((a, b) => start(a).localeCompare(start(b)))
  const done = services
    .filter((s) => !isPending(s, now))
    .sort((a, b) => start(b).localeCompare(start(a)))
  const weekEnd = shiftCalendarDay(now.date, 6)
  const next = pending[0]
  const lists: Record<DriverFilter, Service[]> = {
    next: next ? [next] : [],
    upcoming: pending,
    week: pending.filter((s) => s.trip.date <= weekEnd),
    done,
    all: [...pending, ...done],
  }
  return { next, lists }
}

/** «Hoy», «Mañana», «En 5 días» para el servicio siguiente. */
export function daysUntilLabel(date: string, today: string) {
  const days = Math.round(
    (Date.parse(date + 'T12:00:00Z') - Date.parse(today + 'T12:00:00Z')) / 86_400_000,
  )
  if (days <= 0) return 'Hoy'
  if (days === 1) return 'Mañana'
  return 'En ' + days + ' días'
}
