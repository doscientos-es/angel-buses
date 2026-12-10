import { describe, expect, it } from 'vitest'

import {
  billingPageSlice,
  changeBillingSort,
  selectBillingResults,
  validateBillingSearch,
} from './billing-list'
import { invoicesCsv } from './invoice-export'
import { fallbackTrip, type Service } from './operations'

function service(reference: string, customer: string, patch: Partial<Service> = {}): Service {
  return {
    reference,
    customer,
    channel: 'Correo',
    message: '',
    received: '',
    trip: { ...fallbackTrip, date: '2026-12-11', origin: 'Mataró', destination: 'Vic' },
    stage: 'published',
    quoteCents: 50000,
    payments: 0,
    events: [],
    invoices: [],
    ...patch,
  }
}

const services = [
  service('TB-02', 'Institut Élan', {
    invoices: [
      { id: 'TB-02-F1', kind: 'deposit', cents: 10000 },
      { id: 'TB-02-F2', kind: 'balance', cents: 40000 },
    ],
  }),
  service('TB-01', 'Escola Bassa', {
    quoteCents: 99000,
    invoices: [{ id: 'TB-01-F1', kind: 'deposit', cents: 29700 }],
  }),
  service('TB-03', 'Empresa oculta', { stage: 'assigned' }),
]

describe('billing list search', () => {
  it('validates independent panels, filters, sorts and pages in the URL', () => {
    expect(
      validateBillingSearch({
        tab: 'servicios',
        estado: 'pending',
        tipo: 'balance',
        ordenServicios: 'total:desc',
        ordenFacturas: 'service:asc',
        paginaServicios: '2',
        paginaFacturas: -3,
        fecha: '31/12/2026',
      }),
    ).toMatchObject({
      tab: 'servicios',
      estado: 'pending',
      tipo: 'balance',
      ordenServicios: 'total:desc',
      ordenFacturas: undefined,
      paginaServicios: 2,
      paginaFacturas: undefined,
      fecha: undefined,
    })
  })

  it('filters exact document references without including sibling invoices', () => {
    const result = selectBillingResults(services, { q: 'ELAN TB-02-F2 vic' })
    expect(result.invoices.map((row) => row.id)).toEqual(['TB-02-F2'])
    expect(result.services.map((row) => row.reference)).toEqual(['TB-02'])
  })

  it('independently filters invoice type and available services and sorts by numeric amounts', () => {
    const result = selectBillingResults(services, {
      tipo: 'deposit',
      estado: 'pending',
      ordenFacturas: 'cents:asc',
    })
    expect(result.invoices.map((row) => row.cents)).toEqual([10000, 29700])
    expect(result.services.map((row) => row.reference)).toEqual(['TB-01'])
    expect(changeBillingSort('cents:asc', 'cents')).toBe('cents:desc')
  })

  it('keeps the filtered export complete regardless of the visible page', () => {
    const { invoices } = selectBillingResults(services, { tipo: 'deposit' })
    const page = billingPageSlice(invoices, 20, 1)
    expect(page).toMatchObject({ page: 2, first: 2, last: 2, count: 2 })
    expect(page.rows).toHaveLength(1)
    expect(invoicesCsv(invoices)).toContain('TB-01-F1')
    expect(invoicesCsv(invoices)).toContain('TB-02-F1')
    expect(invoicesCsv(invoices)).not.toContain('TB-02-F2')
  })
})
