import { describe, expect, it } from 'vitest'

import { applyServiceAction, defaultQuote } from '../application/service-actions'
import { localAssistant } from '../infrastructure/demo-adapters'
import { fixture } from '../infrastructure/sample-data'
import { invoiceOptions, suggestAssignment } from './operations'

describe('recorrido de Torres Bus', () => {
  it('mantiene referencia, cancela seguimiento y genera facturación solo después de publicar', () => {
    const base = fixture.services[0]
    if (!base) throw new Error('No hay solicitud de ejemplo')
    const trip = localAssistant.extract(base.message)
    expect(trip).toMatchObject({
      passengers: 46,
      kilometers: 144,
      origin: 'Mataró',
      destination: 'Girona',
    })
    let row = applyServiceAction(
      base,
      { kind: 'quote', trip, cents: defaultQuote(trip) },
      fixture.services,
    )
    expect(() => applyServiceAction(row, { kind: 'invoice', invoiceKind: 'single' }, [])).toThrow()
    row = applyServiceAction(row, { kind: 'send' }, [])
    expect(row.followUp).toBeTruthy()
    row = applyServiceAction(row, { kind: 'accept' }, [])
    expect(row.followUp).toBeUndefined()
    const pair = suggestAssignment(row, fixture.services)
    if (!pair) throw new Error('No hay recursos de ejemplo')
    expect(pair.vehicleId).toBe('flota-02')
    row = applyServiceAction(row, { kind: 'assign', ...pair }, fixture.services)
    row = applyServiceAction(row, { kind: 'publish' }, fixture.services)
    row = applyServiceAction(row, { kind: 'invoice', invoiceKind: 'deposit' }, [])
    row = applyServiceAction(row, { kind: 'invoice', invoiceKind: 'balance' }, [])
    expect(row.reference).toBe(base.reference)
    expect(invoiceOptions(row)).toEqual([])
    expect(row.invoices.reduce((sum, i) => sum + i.cents, 0)).toBe(row.quoteCents)
  })
})
