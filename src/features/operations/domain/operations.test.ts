import { describe, expect, it } from 'vitest'

import { runAutomations } from '../application/confirmation-automation'
import { applyServiceAction, defaultQuote } from '../application/service-actions'
import { localAssistant } from '../infrastructure/demo-adapters'
import { createFixture, fixture } from '../infrastructure/sample-data'
import { HOUR } from './confirmation'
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
    expect(row.confirmation?.status).toBe('pending')
    row = applyServiceAction(row, { kind: 'accept' }, [])
    expect(row.confirmation?.status).toBe('confirmed')
    expect(row.confirmation?.steps.every((s) => s.state === 'cancelled')).toBe(true)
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

describe('confirmación automática del presupuesto', () => {
  const t0 = Date.parse('2026-12-10T09:00:00Z')
  const sent = () => {
    const draft = fixture.services.find((s) => s.stage === 'draft' || s.reference === 'TB-0261')
    if (!draft) throw new Error('Sin muestra')
    const base = { ...draft, stage: 'draft' as const, quoteCents: 50_000, confirmation: undefined }
    return applyServiceAction(base, { kind: 'send' }, [], t0)
  }
  const run = (service: ReturnType<typeof sent>, at: number) =>
    runAutomations({ version: 2, clockOffsetMs: 0, services: [service] }, at).services[0]
  const states = (s?: ReturnType<typeof sent>) => s?.confirmation?.steps.map((x) => x.state)

  it('calcula los plazos desde la solicitud de confirmación', () => {
    const steps = sent().confirmation?.steps.map((s) => s.dueAt - t0)
    expect(steps).toEqual([24 * HOUR, 48 * HOUR, 7 * 24 * HOUR])
  })
  it('envía el primer aviso a las 24 h, el segundo a las 48 h y deniega a los 7 días', () => {
    const s = sent()
    expect(states(run(s, t0 + 23 * HOUR))).toEqual(['scheduled', 'scheduled', 'scheduled'])
    expect(states(run(s, t0 + 24 * HOUR))).toEqual(['done', 'scheduled', 'scheduled'])
    expect(states(run(s, t0 + 49 * HOUR))).toEqual(['done', 'done', 'scheduled'])
    const denied = run(s, t0 + 7 * 24 * HOUR)
    expect(denied?.stage).toBe('denied')
    expect(denied?.confirmation).toMatchObject({ status: 'denied', resolvedBy: 'automatic' })
  })
  it('no duplica avisos al ejecutarse varias veces ni al recargar', () => {
    const once = run(sent(), t0 + 30 * HOUR)
    if (!once) throw new Error('Sin servicio')
    const ws = { version: 2 as const, clockOffsetMs: 0, services: [once] }
    expect(runAutomations(ws, t0 + 31 * HOUR)).toBe(ws)
    expect(once.confirmation?.steps[0]?.doneAt).toBe(t0 + 24 * HOUR)
  })
  it('cancela los avisos pendientes al confirmar o denegar y no sobrescribe la resolución', () => {
    const confirmed = applyServiceAction(sent(), { kind: 'accept' }, [], t0 + 30 * HOUR)
    expect(states(confirmed)).toEqual(['cancelled', 'cancelled', 'cancelled'])
    expect(run(confirmed, t0 + 10 * 24 * HOUR)).toBe(confirmed)
    expect(() => applyServiceAction(confirmed, { kind: 'deny' }, [], t0 + 31 * HOUR)).toThrow()
    const denied = applyServiceAction(sent(), { kind: 'deny' }, [], t0 + HOUR)
    expect(denied.stage).toBe('denied')
    expect(() => applyServiceAction(denied, { kind: 'accept' }, [], t0 + 2 * HOUR)).toThrow()
  })
  it('incluye muestras en cada momento del flujo', () => {
    const now = Date.now()
    const kinds = createFixture(now).services.flatMap((s) =>
      s.confirmation ? [s.confirmation.status + ':' + states(s)?.join('/')] : [],
    )
    expect(kinds).toEqual(
      expect.arrayContaining([
        'pending:scheduled/scheduled/scheduled',
        'pending:done/scheduled/scheduled',
        'pending:done/done/scheduled',
        'confirmed:done/cancelled/cancelled',
        'denied:done/done/done',
      ]),
    )
  })
})
