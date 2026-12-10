import { describe, expect, it } from 'vitest'

import { applyServiceAction, defaultQuote } from '../application/service-actions'
import { localAssistant } from '../infrastructure/demo-adapters'
import { fixture } from '../infrastructure/sample-data'

const base = fixture.services.find(({ reference }) => reference === 'TB-0261')
if (!base) throw new Error('No hay solicitud de prueba.')
const trip = localAssistant.extract(base.message)
const cents = defaultQuote(trip)
const quote = { kind: 'quote' as const, trip, cents }
const draft = () => applyServiceAction(base, quote, [])

describe('reintentos en acciones de servicio', () => {
  it('guarda el presupuesto una vez e ignora cambios de espacios en origen o destino', () => {
    const saved = draft()
    expect(saved.stage).toBe('draft')
    expect(saved.events).toHaveLength(base.events.length + 1)
    expect(applyServiceAction(saved, quote, [])).toBe(saved)
    expect(
      applyServiceAction(saved, { ...quote, trip: { ...trip, origin: ' ' + trip.origin } }, []),
    ).toBe(saved)
  })

  it('conserva los plazos del presupuesto enviado si no cambian sus datos', () => {
    const sent = applyServiceAction(draft(), { kind: 'send' }, [], 1_000)
    expect(applyServiceAction(sent, quote, [], 2_000)).toBe(sent)
    expect(applyServiceAction(sent, { kind: 'send' }, [], 2_000)).toBe(sent)

    const revised = applyServiceAction(sent, { ...quote, cents: cents + 500 }, [], 2_000)
    expect(revised).toMatchObject({ stage: 'draft', quoteCents: cents + 500 })
    expect(revised.confirmation).toBeUndefined()
    expect(revised.events).toHaveLength(sent.events.length + 1)
  })

  it('no pierde una asignación al repetir el presupuesto o la misma asignación', () => {
    const sent = applyServiceAction(draft(), { kind: 'send' }, [])
    const booked = applyServiceAction(sent, { kind: 'accept' }, [])
    const assign = { kind: 'assign' as const, vehicleId: 'flota-01', driverId: 'conductor-01' }
    const assigned = applyServiceAction(booked, assign, [])
    expect(applyServiceAction(assigned, quote, [])).toBe(assigned)
    expect(applyServiceAction(assigned, assign, [])).toBe(assigned)
    expect(applyServiceAction(assigned, { kind: 'accept' }, [])).toBe(assigned)
    const published = applyServiceAction(assigned, { kind: 'publish' }, [])
    expect(applyServiceAction(published, { kind: 'publish' }, [])).toBe(published)

    const revised = applyServiceAction(
      assigned,
      { ...quote, trip: { ...trip, kilometers: 200 } },
      [],
    )
    expect(revised).toMatchObject({ stage: 'booked', vehicleId: undefined, driverId: undefined })
    expect(revised.events).toHaveLength(assigned.events.length + 1)
  })

  it('rechaza el segundo intento del mismo formulario de pago sin impedir otro pago del mismo importe', () => {
    const sent = applyServiceAction(draft(), { kind: 'send' }, [])
    const booked = applyServiceAction(sent, { kind: 'accept' }, [])
    const pay = { kind: 'payment' as const, cents: 100, expectedPayments: booked.payments }
    const paidOnce = applyServiceAction(booked, pay, [])
    expect(() => applyServiceAction(paidOnce, pay, [])).toThrow('El saldo ha cambiado.')
    expect(paidOnce.payments).toBe(booked.payments + 100)
    expect(paidOnce.events).toHaveLength(booked.events.length + 1)
    const paidTwice = applyServiceAction(
      paidOnce,
      { ...pay, expectedPayments: paidOnce.payments },
      [],
    )
    expect(paidTwice.payments).toBe(booked.payments + 200)
  })

  it('no duplica una denegación manual ni una edición idéntica de la solicitud', () => {
    const sent = applyServiceAction(draft(), { kind: 'send' }, [])
    const denied = applyServiceAction(sent, { kind: 'deny' }, [])
    expect(applyServiceAction(denied, { kind: 'deny' }, [])).toBe(denied)
    expect(
      applyServiceAction(
        sent,
        { kind: 'edit', customer: sent.customer, channel: sent.channel, message: sent.message },
        [],
      ),
    ).toBe(sent)
  })
})
