import { describe, expect, it } from 'vitest'

import { applyServiceAction } from '../application/service-actions'
import { assignmentAvailability } from './assignment-availability'
import { assignmentIssue, suggestAssignment, type Resources, type Service } from './operations'

const resources: Resources = {
  vehicles: [
    { id: 'bus-a', name: 'Autocar A', plate: 'SIM-A', seats: 35 },
    { id: 'bus-b', name: 'Autocar B', plate: 'SIM-B', seats: 50 },
    { id: 'bus-c', name: 'Autocar C', plate: 'SIM-C', seats: 55 },
  ],
  drivers: [
    { id: 'crew-a', name: 'Piloto A', initials: 'PA' },
    { id: 'crew-b', name: 'Piloto B', initials: 'PB' },
    { id: 'crew-c', name: 'Piloto C', initials: 'PC' },
  ],
}

function service(
  reference: string,
  start: string,
  end: string,
  changes: Partial<Service> = {},
): Service {
  return {
    reference,
    customer: 'Cliente de prueba',
    channel: 'Web',
    message: '',
    received: '',
    trip: {
      date: '2026-12-14',
      departure: start,
      arrival: end,
      origin: 'Origen de prueba',
      destination: 'Destino de prueba',
      passengers: 40,
      kilometers: 55,
    },
    stage: 'assigned',
    vehicleId: 'bus-b',
    driverId: 'crew-a',
    events: [],
    invoices: [],
    payments: 0,
    ...changes,
  }
}

describe('availability and assignment conflict details', () => {
  const target = service('TEST-NEW', '09:00', '11:00', { stage: 'booked' })

  it('explains each busy resource, same-service dual conflicts and true intersections', () => {
    const vehicleOnly = service('TEST-BUS', '08:00', '09:30', { driverId: 'crew-b' })
    const driverOnly = service('TEST-CREW', '10:30', '12:00', {
      vehicleId: 'bus-c',
      stage: 'published',
    })
    const both = service('TEST-BOTH', '09:15', '10:15')
    const result = assignmentAvailability(
      target,
      [vehicleOnly, driverOnly, both],
      'bus-b',
      'crew-a',
      resources,
    )
    expect(result.capacity).toBeNull()
    expect(result.clashes).toMatchObject([
      {
        reference: 'TEST-BUS',
        date: '2026-12-14',
        vehicle: { name: 'Autocar B' },
        driver: undefined,
        reserved: { departure: '08:00', arrival: '09:30' },
        overlap: { departure: '09:00', arrival: '09:30' },
      },
      {
        reference: 'TEST-CREW',
        driver: { name: 'Piloto A' },
        vehicle: undefined,
        overlap: { departure: '10:30', arrival: '11:00' },
      },
      {
        reference: 'TEST-BOTH',
        vehicle: { id: 'bus-b' },
        driver: { id: 'crew-a' },
        overlap: { departure: '09:15', arrival: '10:15' },
      },
    ])
    expect(assignmentIssue(target, [vehicleOnly, driverOnly], 'bus-b', 'crew-a', resources)).toBe(
      'Conflicto de horario con TEST-BUS.',
    )
  })

  it('does not block touching slots, another day, unassigned reservations or the service itself', () => {
    const anotherDay = service('TEST-DATE', '09:30', '10:30')
    anotherDay.trip.date = '2026-12-15'
    const rows = [
      { ...target, stage: 'assigned' as const },
      service('TEST-END', '07:00', '09:00'),
      service('TEST-START', '11:00', '13:00'),
      service('TEST-PENDING', '09:30', '10:30', { stage: 'booked' }),
      anotherDay,
    ]
    expect(assignmentAvailability(target, rows, 'bus-b', 'crew-a', resources).clashes).toEqual([])
    expect(assignmentIssue(target, rows, 'bus-b', 'crew-a', resources)).toBeNull()
  })

  it('reports capacity separately and never manufactures a time for damaged historical data', () => {
    const incomplete = service('TEST-PARTIAL', '', '10:00', { vehicleId: 'bus-a' })
    const result = assignmentAvailability(target, [incomplete], 'bus-a', 'crew-a', resources)
    expect(result.capacity).toMatchObject({ passengers: 40, missing: 5, vehicle: { seats: 35 } })
    expect(result.clashes[0]).toMatchObject({
      reference: incomplete.reference,
      reserved: null,
      overlap: null,
    })
    expect(assignmentIssue(target, [incomplete], 'bus-a', 'crew-a', resources)).toMatch(/plazas/)
  })

  it('still blocks saving and publishing, but can suggest a different available driver and vehicle', () => {
    const conflict = service('TEST-BOTH', '09:15', '10:15')
    const assigned = { ...target, stage: 'assigned' as const }
    expect(() =>
      applyServiceAction(
        target,
        { kind: 'assign', vehicleId: 'bus-b', driverId: 'crew-a' },
        [conflict],
        0,
        resources,
      ),
    ).toThrow('Conflicto de horario')
    expect(() =>
      applyServiceAction(assigned, { kind: 'publish' }, [conflict], 0, resources),
    ).toThrow('Conflicto de horario')
    expect(suggestAssignment(target, [conflict], resources)).toEqual({
      vehicleId: 'bus-c',
      driverId: 'crew-b',
    })
  })
})
