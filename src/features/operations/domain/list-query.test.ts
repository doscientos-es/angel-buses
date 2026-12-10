import { describe, expect, it } from 'vitest'

import { parseInboxSearch, queryRequests } from './list-query'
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
