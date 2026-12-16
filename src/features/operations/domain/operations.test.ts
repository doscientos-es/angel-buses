import { describe, expect, it } from 'vitest'

import { runAutomations } from '../application/confirmation-automation'
import {
  applyResourceAction,
  driverFieldErrors,
  vehicleFieldErrors,
} from '../application/resource-actions'
import { applyServiceAction, defaultQuote } from '../application/service-actions'
import { localAssistant } from '../infrastructure/demo-adapters'
import { createFixture, fixture } from '../infrastructure/sample-data'
import { HOUR } from './confirmation'
import { defaultResources, invoiceOptions, suggestAssignment } from './operations'

describe('conductores, vehiculos y servicios editables', () => {
  const ws = createFixture()
  it('da de alta, edita y elimina un conductor', () => {
    let next = applyResourceAction(ws, { kind: 'saveDriver', name: '  Pau   Sala ' })
    const added = next.resources.drivers.at(-1)
    expect(added).toMatchObject({ id: 'conductor-04', name: 'Pau Sala', initials: 'PS' })
    next = applyResourceAction(next, { kind: 'saveDriver', id: 'conductor-04', name: 'Pau Soler' })
    expect(next.resources.drivers.at(-1)?.name).toBe('Pau Soler')
    next = applyResourceAction(next, { kind: 'removeDriver', id: 'conductor-04' })
    expect(next.resources.drivers).toHaveLength(3)
    expect(() => applyResourceAction(next, { kind: 'saveDriver', name: 'marta vidal' })).toThrow()
  })
  it('guarda la ficha del conductor limpia y rechaza datos no válidos', () => {
    const next = applyResourceAction(ws, {
      kind: 'saveDriver',
      name: 'Pau Sala',
      profile: {
        email: ' Pau@TorresBus.es ',
        phone: '600  123 456',
        document: '12345678-z',
        licence: 'D',
        licenceExpiry: '2030-05-01',
        hiredOn: '2026-12-14',
      },
    })
    expect(next.resources.drivers.at(-1)).toMatchObject({
      email: 'pau@torresbus.es',
      phone: '600 123 456',
      document: '12345678Z',
      licence: 'D',
      licenceExpiry: '2030-05-01',
      hiredOn: '2026-12-14',
    })
    const bad = (profile: object) => () =>
      applyResourceAction(ws, { kind: 'saveDriver', name: 'Pau Sala', profile })
    expect(bad({ email: 'pau@' })).toThrow(/correo/u)
    expect(bad({ phone: '12345' })).toThrow(/teléfono/u)
    expect(bad({ document: 'ABC' })).toThrow(/DNI/u)
  })
  it('marca cada campo incorrecto del formulario de conductor', () => {
    const drivers = ws.resources.drivers
    expect(driverFieldErrors('X', {}, drivers)).toMatchObject({
      name: expect.any(String),
      email: expect.any(String),
      phone: expect.any(String),
    })
    expect(
      Object.keys(
        driverFieldErrors('Marta Vidal', { email: 'a@', phone: '12', document: 'ABC' }, drivers),
      ).sort(),
    ).toEqual(['document', 'email', 'name', 'phone'])
    expect(
      driverFieldErrors('Pau Sala', { email: 'pau@torresbus.es', phone: '600123456' }, drivers),
    ).toEqual({})
  })
  it('marca cada campo incorrecto del formulario de vehiculo', () => {
    const vehicles = ws.resources.vehicles
    expect(Object.keys(vehicleFieldErrors('', '', '', vehicles)).sort()).toEqual(['name', 'seats'])
    expect(vehicleFieldErrors('Autocar 99', '120', '', vehicles)).toEqual({
      seats: expect.any(String),
    })
    expect(vehicleFieldErrors('Autocar 99', '55', '1234 ABC', vehicles)).toEqual({})
  })
  it('no elimina recursos asignados ni reduce plazas por debajo de los viajeros', () => {
    const used = ws.services.find((s) => s.stage === 'published' && s.vehicleId && s.driverId)
    if (!used?.vehicleId || !used.driverId) throw new Error('Sin servicio publicado')
    expect(() =>
      applyResourceAction(ws, { kind: 'removeDriver', id: used.driverId ?? '' }),
    ).toThrow()
    expect(() =>
      applyResourceAction(ws, { kind: 'removeVehicle', id: used.vehicleId ?? '' }),
    ).toThrow()
    expect(() =>
      applyResourceAction(ws, {
        kind: 'saveVehicle',
        id: used.vehicleId,
        name: 'X1',
        seats: 5,
        plate: '',
      }),
    ).toThrow()
  })
  it('un conductor nuevo se puede asignar y se libera la asignacion', () => {
    const next = applyResourceAction(ws, { kind: 'saveDriver', name: 'Pau Sala' })
    const booked = next.services.find((s) => s.stage === 'booked')
    if (!booked) throw new Error('Sin reserva')
    const free = applyServiceAction(
      booked,
      { kind: 'assign', vehicleId: 'flota-01', driverId: 'conductor-04' },
      [],
      Date.now(),
      next.resources,
    )
    expect(free.driverId).toBe('conductor-04')
    const back = applyServiceAction(free, { kind: 'unassign' }, [])
    expect(back).toMatchObject({ stage: 'booked', vehicleId: undefined })
    expect(() =>
      applyServiceAction(booked, { kind: 'edit', customer: ' ', channel: 'Web', message: 'x' }, []),
    ).toThrow()
    expect(
      applyServiceAction(
        booked,
        { kind: 'edit', customer: 'Nuevo', channel: 'Web', message: 'm' },
        [],
      ).customer,
    ).toBe('Nuevo')
  })
})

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
    runAutomations(
      { version: 2, clockOffsetMs: 0, resources: defaultResources, services: [service] },
      at,
    ).services[0]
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
    const ws = {
      version: 2 as const,
      clockOffsetMs: 0,
      resources: defaultResources,
      services: [once],
    }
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
