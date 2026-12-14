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
    const pay = {
      kind: 'payment' as const,
      cents: 100,
      method: 'cash' as const,
      expectedPayments: booked.payments,
    }
    const paidOnce = applyServiceAction(booked, pay, [])
    expect(() => applyServiceAction(paidOnce, pay, [])).toThrow('El saldo ha cambiado.')
    expect(paidOnce.payments).toBe(booked.payments + 100)
    expect(paidOnce.events).toHaveLength(booked.events.length + 1)
    expect(paidOnce.events[0]?.title).toContain('Efectivo')
    expect(paidOnce.paymentRecords).toEqual([
      { cents: 100, method: 'cash', recordedAt: expect.any(Number) },
    ])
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

describe('importe y procedencia del presupuesto', () => {
  it('conserva los conceptos de tarifa solo cuando se aplican explícitamente', () => {
    const scheduled = { ...trip, passengers: 24, kilometers: 120 }
    const priced = applyServiceAction(
      base,
      { kind: 'quote', trip: scheduled, cents: 24620, pricingKind: 'tariff' },
      [],
    )
    expect(priced.quotePricing).toEqual({
      kind: 'tariff',
      baseCents: 9500,
      kilometers: 120,
      rateCents: 126,
      distanceCents: 15120,
      totalCents: 24620,
    })
    expect(defaultQuote({ ...scheduled, passengers: 25 })).toBe(29300)
    const manual = applyServiceAction(
      priced,
      { kind: 'quote', trip: scheduled, cents: 25000, pricingKind: 'manual' },
      [],
    )
    expect(manual.quotePricing).toEqual({ kind: 'manual' })
    expect(() =>
      applyServiceAction(
        priced,
        { kind: 'quote', trip: scheduled, cents: 1, pricingKind: 'tariff' },
        [],
      ),
    ).toThrow('El total no coincide')
  })

  it('puede registrar un desglose sin cambiar el estado ni los plazos del presupuesto existente', () => {
    const sent = applyServiceAction(draft(), { kind: 'send' }, [], 1000)
    const same = applyServiceAction(sent, { ...quote, pricingKind: 'tariff' }, [], 2000)
    expect(same.stage).toBe('quoted')
    expect(same.confirmation).toBe(sent.confirmation)
    expect(same.quotePricing?.kind).toBe('tariff')
  })
})
