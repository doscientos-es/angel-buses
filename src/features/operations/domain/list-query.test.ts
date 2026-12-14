import { describe, expect, it } from 'vitest'

import { parseClientsSearch, parseInboxSearch, queryClients, queryRequests } from './list-query'
import { fallbackTrip, type Service } from './operations'

function row(reference: string, extra: Partial<Service> = {}): Service {
  return {
    reference,
    customer: 'Òscar',
    channel: 'Teléfono',
    message: 'Servicio escolar',
    received: '2026-12-10',
    trip: { ...fallbackTrip, origin: 'Mataró', destination: 'Vic' },
    stage: 'new',
    events: [],
    invoices: [],
    payments: 0,
    ...extra,
  }
}
describe('requests query', () => {
  it('combines channel, stage and accent-insensitive terms', () => {
    const rows = [
      row('001'),
      row('002', { channel: 'Web' }),
      row('003', { stage: 'published' }),
      row('004', { customer: 'Pau' }),
    ]
    const search = parseInboxSearch({ canal: 'Teléfono', estado: 'new', q: 'mataro oscar' })
    expect(queryRequests(rows, search).rows.map((entry) => entry.reference)).toEqual(['001'])
  })

  it('sorts amounts numerically, keeps missing amounts last and does not mutate the source', () => {
    const rows = [
      row('004'),
      row('002', { quoteCents: 2 }),
      row('001', { quoteCents: 0 }),
      row('003', { quoteCents: 10 }),
    ]
    expect(
      queryRequests(rows, { orden: 'importe', dir: 'desc' }).rows.map((entry) => entry.reference),
    ).toEqual(['003', '002', '001', '004'])
    expect(rows[0]?.reference).toBe('004')
  })
})

describe('clients query', () => {
  it('groups names from requests without accents or extra whitespace and counts reservations', () => {
    const rows = [
      row('001', { customer: ' Òscar   Serra ' }),
      row('002', { customer: 'oscar serra', stage: 'booked' }),
      row('003', { customer: 'Marta', stage: 'denied' }),
      row('004', { customer: ' ' }),
    ]
    expect(queryClients(rows, { q: 'oscar' }).rows).toEqual([
      { name: 'Òscar Serra', requests: 2, bookings: 1 },
    ])
    expect(queryClients(rows, {}).total).toBe(2)
  })

  it('sorts and paginates the filtered clients, and validates URL state', () => {
    const rows = Array.from({ length: 12 }, (_, index) =>
      row(String(index), { customer: `Cliente ${index + 1}` }),
    )
    const result = queryClients(rows, parseClientsSearch({ q: 'cliente', pagina: '2' }))
    expect(result.total).toBe(12)
    expect(result.rows.map((client) => client.name)).toEqual(['Cliente 11', 'Cliente 12'])
    expect(parseClientsSearch({ q: 123, pagina: '-1' })).toEqual({
      q: undefined,
      pagina: undefined,
    })
  })
})
