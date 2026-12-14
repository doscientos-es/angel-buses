import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { AssignmentAvailability } from '../domain/assignment-availability'
import { AssignmentAvailabilityAlert } from './assignment-availability-alert'

const vehicle = { id: 'bus', name: 'Autocar de prueba', plate: 'SIM-1', seats: 29 }
const driver = { id: 'crew', name: 'Conductor de prueba', initials: 'CP' }
const availability: AssignmentAvailability = {
  vehicle,
  driver,
  capacity: { vehicle, passengers: 30, missing: 1 },
  clashes: [
    {
      reference: 'TEST-001',
      customer: 'Grupo de prueba',
      date: '2026-12-14',
      vehicle,
      driver,
      reserved: { departure: '08:45', arrival: '10:30' },
      overlap: { departure: '09:15', arrival: '10:30' },
    },
  ],
}

describe('traffic assignment alert', () => {
  it('renders capacity, both names, one conflicting service, and two distinguished time windows', () => {
    const html = renderToStaticMarkup(<AssignmentAvailabilityAlert availability={availability} />)
    expect(html).toContain('role="alert"')
    expect(html).toContain('29 plazas para 30 viajeros')
    expect(html).toContain('Falta 1 plaza')
    expect(html).toContain('Vehículo: Autocar de prueba')
    expect(html).toContain('Conductor: Conductor de prueba')
    expect(html.match(/TEST-001/g)).toHaveLength(1)
    expect(html).toContain('Horario del servicio:')
    expect(html).toContain('Coinciden:')
    for (const time of ['08:45', '09:15', '10:30'])
      expect(html.toLowerCase()).toContain(`datetime="2026-12-14t${time}"`)
    expect(html).toContain('Sugerir asignación')
  })

  it('does not display invented hours and hides the panel once the choices are viable', () => {
    const clash = availability.clashes[0]
    if (!clash) throw new Error('Missing fixture')
    const html = renderToStaticMarkup(
      <AssignmentAvailabilityAlert
        availability={{
          ...availability,
          capacity: null,
          clashes: [{ ...clash, reserved: null, overlap: null }],
        }}
      />,
    )
    expect(html).toContain('Sin horas completas')
    expect(html).not.toContain('Coinciden:')
    expect(html.toLowerCase()).not.toContain('datetime=')
    expect(
      renderToStaticMarkup(
        <AssignmentAvailabilityAlert
          availability={{ ...availability, capacity: null, clashes: [] }}
        />,
      ),
    ).toBe('')
  })
})
