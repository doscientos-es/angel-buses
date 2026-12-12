import { describe, expect, it } from 'vitest'

import { parseTrafficSearch, queryTraffic } from './list-query'
import { defaultResources, fallbackTrip, type Service, type Workspace } from './operations'
import {
  agendaStripDates,
  calendarDates,
  parseCalendarDate,
  placeTrafficEvents,
  shiftCalendarPeriod,
} from './traffic-calendar'

function service(
  reference: string,
  departure: string,
  arrival: string,
  date = '2026-12-10',
  extra: Partial<Service> = {},
): Service {
  return {
    reference,
    customer: 'École',
    channel: 'Correo',
    message: '',
    received: date,
    stage: 'assigned',
    driverId: 'conductor-01',
    vehicleId: 'flota-01',
    trip: { ...fallbackTrip, date, departure, arrival, origin: 'Mataró', destination: 'Vic' },
    events: [],
    invoices: [],
    payments: 0,
    ...extra,
  }
}
function workspace(services: Service[]): Workspace {
  return { version: 2, services, resources: defaultResources, clockOffsetMs: 0 }
}

describe('traffic calendar', () => {
  it('uses Monday to Sunday and handles leap days and invalid URL dates', () => {
    expect(calendarDates('2026-12-10', 'semana')).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
    ])
    expect(calendarDates('2026-12-10', 'mes')).toHaveLength(42)
    expect(calendarDates('2026-12-10', 'mes')[0]).toBe('2026-11-30')
    expect(shiftCalendarPeriod('2028-01-31', 'mes', 1, '2026-12-11')).toBe('2028-02')
    expect(shiftCalendarPeriod('2026-11-18', 'mes', 1, '2026-12-11')).toBe('2026-12-11')
    expect(shiftCalendarPeriod('2026-12-18', 'mes', -1, '2026-12-11')).toBe('2026-11')
    expect(shiftCalendarPeriod('2026-12-31', 'mes', 1, '2026-12-11')).toBe('2027-01')
    expect(parseCalendarDate('2026-02-31')).toBeUndefined()
    expect(parseTrafficSearch({ pagina: '-2', orden: 'x', vista: 'x', fecha: 1 })).toMatchObject({
      pagina: undefined,
      orden: undefined,
      vista: undefined,
      fecha: undefined,
    })
  })

  it('separates concurrent event cards and reuses space for later bookings', () => {
    const rows = [
      service('TC-001', '09:00', '10:00'),
      service('TC-002', '09:15', '11:00'),
      service('TC-003', '11:00', '12:00'),
    ]
    expect(placeTrafficEvents(rows).map(({ lane, lanes }) => [lane, lanes])).toEqual([
      [0, 2],
      [1, 2],
      [0, 1],
    ])
  })

  it('applies team and text filters throughout the week while preserving direct detail access', () => {
    const rows = [
      service('TC-001', '10:00', '12:00'),
      service('TC-002', '08:00', '09:00', '2026-12-11'),
      service('TC-003', '14:00', '16:00', '2026-12-15'),
      service('TC-004', '11:00', '12:00', '2026-12-12', { driverId: 'conductor-02' }),
    ]
    const result = queryTraffic(workspace(rows), {
      vista: 'semana',
      fecha: '2026-12-10',
      q: 'marta mataro',
      conductor: 'conductor-01',
      ref: 'TC-003',
    })
    expect(result.periodRows.map((row) => row.reference)).toEqual(['TC-001', 'TC-002'])
    expect(result.focus?.reference).toBe('TC-003')
  })

  it('sorts the agenda before paginating and clamps a stale high page', () => {
    const rows = Array.from({ length: 11 }, (_, i) =>
      service('TC-' + (i + 1), '09:00', '10:00', '2026-12-10', { customer: 'Cliente ' + (11 - i) }),
    )
    const page = queryTraffic(workspace(rows), { orden: 'cliente', dir: 'desc', pagina: 20 })
    expect(page).toMatchObject({ page: 2, pages: 2, total: 11, first: 11, last: 11 })
    expect(page.rows[0]?.customer).toBe('Cliente 1')
  })
})

describe('agendaStripDates', () => {
  it('centra la selección y se desplaza con ella', () => {
    expect(agendaStripDates('2026-12-31')).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ])
    expect(agendaStripDates('2027-01-01')[3]).toBe('2027-01-01')
  })
})

describe('mes sin día elegido', () => {
  const workspace = { services: [], resources: defaultResources } as unknown as Workspace
  it('acepta fecha=YYYY-MM y no marca ningún día', () => {
    expect(parseTrafficSearch({ fecha: '2027-01' }).fecha).toBe('2027-01')
    expect(parseTrafficSearch({ fecha: '2027-13' }).fecha).toBeUndefined()
    const month = queryTraffic(workspace, { fecha: '2027-01', vista: 'mes' })
    expect(month).toMatchObject({ selection: '2027-01-01', picked: false })
    expect(queryTraffic(workspace, { fecha: '2027-01-15', vista: 'mes' }).picked).toBe(true)
  })
})

describe('cambio de semana', () => {
  it('cae en hoy si está en la semana destino y, si no, en el lunes', () => {
    expect(shiftCalendarPeriod('2026-12-18', 'semana', -1, '2026-12-11')).toBe('2026-12-11')
    expect(shiftCalendarPeriod('2026-12-18', 'semana', 1, '2026-12-11')).toBe('2026-12-21')
    expect(shiftCalendarPeriod('2026-12-11', 'semana', -1, '2026-12-11')).toBe('2026-11-30')
  })
})
