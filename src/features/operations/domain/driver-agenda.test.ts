import { describe, expect, it } from 'vitest'

import {
  daysUntilLabel,
  driverAgenda,
  parseDriverFilter,
  visiblePublishedServices,
} from './driver-agenda'
import { fallbackTrip, type Service } from './operations'

function service(reference: string, date: string, departure: string, arrival: string) {
  return {
    reference,
    trip: { ...fallbackTrip, date, departure, arrival },
  } as Service
}

const now = { date: '2026-12-11', time: '10:00' }
const services = [
  service('far', '2026-12-30', '08:00', '12:00'),
  service('yesterday', '2026-12-10', '08:00', '12:00'),
  service('today-done', '2026-12-11', '07:00', '09:30'),
  service('today-live', '2026-12-11', '09:00', '11:00'),
  service('soon', '2026-12-14', '08:00', '12:00'),
  service('overnight', '2026-12-11', '06:00', '01:00'),
]
const refs = (list: Service[]) => list.map((s) => s.reference)

describe('driverAgenda', () => {
  const { next, lists } = driverAgenda(services, now)

  it('ordena los pendientes y marca el siguiente', () => {
    expect(refs(lists.upcoming)).toEqual(['overnight', 'today-live', 'soon', 'far'])
    expect(next?.reference).toBe('overnight')
    expect(refs(lists.next)).toEqual(['overnight'])
  })

  it('limita la semana a los próximos 7 días', () => {
    expect(refs(lists.week)).toEqual(['overnight', 'today-live', 'soon'])
  })

  it('lista los realizados del más reciente al más antiguo', () => {
    expect(refs(lists.done)).toEqual(['today-done', 'yesterday'])
    expect(lists.all).toHaveLength(services.length)
  })

  it('sin pendientes no hay siguiente', () => {
    expect(driverAgenda([], now).next).toBeUndefined()
  })
})

describe('utilidades', () => {
  it('valida el filtro de la URL', () => {
    expect(parseDriverFilter('week')).toBe('week')
    expect(parseDriverFilter('nope')).toBeUndefined()
  })

  it('describe los días que faltan', () => {
    expect(daysUntilLabel('2026-12-11', '2026-12-11')).toBe('Hoy')
    expect(daysUntilLabel('2026-12-12', '2026-12-11')).toBe('Mañana')
    expect(daysUntilLabel('2026-12-18', '2026-12-11')).toBe('En 7 días')
  })
})

describe('published service resource filters', () => {
  const fixtures: Service[] = [
    {
      ...services[0],
      reference: 'same',
      stage: 'published',
      driverId: 'crew-a',
      vehicleId: 'bus-a',
    },
    {
      ...services[0],
      reference: 'other-vehicle',
      stage: 'published',
      driverId: 'crew-a',
      vehicleId: 'bus-b',
    },
    {
      ...services[0],
      reference: 'other-driver',
      stage: 'published',
      driverId: 'crew-b',
      vehicleId: 'bus-a',
    },
    {
      ...services[0],
      reference: 'unpublished',
      stage: 'assigned',
      driverId: 'crew-a',
      vehicleId: 'bus-a',
    },
  ]

  it('combines both admin filters and clears either without changing the others', () => {
    expect(
      refs(
        visiblePublishedServices(fixtures, {
          kind: 'admin',
          driverId: 'crew-a',
          vehicleId: 'bus-a',
        }),
      ),
    ).toEqual(['same'])
    expect(refs(visiblePublishedServices(fixtures, { kind: 'admin', driverId: 'crew-a' }))).toEqual(
      ['same', 'other-vehicle'],
    )
    expect(refs(visiblePublishedServices(fixtures, { kind: 'admin', vehicleId: 'bus-a' }))).toEqual(
      ['same', 'other-driver'],
    )
    expect(refs(visiblePublishedServices(fixtures, { kind: 'admin' }))).toEqual([
      'same',
      'other-vehicle',
      'other-driver',
    ])
  })

  it('keeps workers limited to their own published services and fails closed without an identity', () => {
    expect(
      refs(visiblePublishedServices(fixtures, { kind: 'driver', ownDriverId: 'crew-b' })),
    ).toEqual(['other-driver'])
    expect(visiblePublishedServices(fixtures, { kind: 'driver' })).toEqual([])
    expect(visiblePublishedServices(fixtures, { kind: 'unavailable' })).toEqual([])
  })
})
