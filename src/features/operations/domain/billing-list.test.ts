import { describe, expect, it } from 'vitest'

import {
  billingPageSlice,
  billingFilterPatch,
  billingStatus,
  clearBillingFilters,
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
      estado: 'advance',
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

  it('distinguishes no invoice, advance and final coverage without using payments', () => {
    const deposit = { id: 'deposit', kind: 'deposit' as const, cents: 10000 }
    const balance = { id: 'balance', kind: 'balance' as const, cents: 40000 }
    const invalid = { id: 'invalid', kind: 'single' as const, cents: -5000 }
    const zero = { id: 'zero', kind: 'deposit' as const, cents: 0 }
    const single = { id: 'single', kind: 'single' as const, cents: 50000 }
    expect(billingStatus(service('TB-NEW', 'Cliente', { payments: 50000 }))).toBe('pending')
    expect(
      billingStatus(service('TB-NEW', 'Cliente', { invoices: [deposit], payments: 50000 })),
    ).toBe('advance')
    expect(billingStatus(service('TB-NEW', 'Cliente', { invoices: [deposit, balance] }))).toBe(
      'invoiced',
    )
    expect(billingStatus(service('TB-NEW', 'Cliente', { invoices: [single] }))).toBe('invoiced')
    expect(billingStatus(service('TB-NEW', 'Cliente', { invoices: [invalid, zero] }))).toBe(
      'pending',
    )
    expect(
      billingStatus(service('TB-NEW', 'Cliente', { invoices: [{ ...deposit, cents: 50000 }] })),
    ).toBe('invoiced')
  })

  it('filters exact customers and inclusive civil dates before paginating or exporting', () => {
    const data = Array.from({ length: 25 }, (_, offset) => {
      const day = offset + 1
      return service('TB-' + day, day < 20 ? 'Cliente A' : 'Cliente A Sur', {
        trip: { ...fallbackTrip, date: '2026-12-' + String(day).padStart(2, '0') },
        invoices: [{ id: 'F-' + day, kind: 'deposit', cents: 10000 }],
      })
    })
    const result = selectBillingResults(data, {
      cliente: 'Cliente A',
      desde: '2026-12-05',
      hasta: '2026-12-22',
      estado: 'advance',
      tipo: 'deposit',
    })
    expect(result.invoices).toHaveLength(15)
    expect(result.services).toHaveLength(15)
    expect(result.customers).toEqual(['Cliente A', 'Cliente A Sur'])
    expect(billingPageSlice(result.invoices, 1)).toMatchObject({
      count: 15,
      pageCount: 2,
      first: 1,
      last: 10,
    })
    expect(billingPageSlice(result.invoices, 2).rows.map((row) => row.id)).toEqual([
      'F-9',
      'F-8',
      'F-7',
      'F-6',
      'F-5',
    ])
    const csv = invoicesCsv(result.invoices)
    expect(csv).toContain('"F-19"')
    expect(csv).toContain('"F-5"')
    expect(csv).not.toContain('"F-20"')
  })

  it('supports old single-day links, rejects invalid actual dates and normalizes inverted URLs', () => {
    expect(selectBillingResults(services, { fecha: '2026-12-11' }).invoices).toHaveLength(3)
    expect(validateBillingSearch({ fecha: '2026-02-29', desde: '2026-02-30' })).toMatchObject({
      fecha: undefined,
      desde: undefined,
    })
    expect(
      validateBillingSearch({
        fecha: '2026-12-01',
        desde: '2026-12-15',
        hasta: '2026-12-02',
        estado: 'advance',
      }),
    ).toMatchObject({
      fecha: undefined,
      desde: '2026-12-02',
      hasta: '2026-12-15',
      estado: 'advance',
    })
  })

  it('resets both pages on shared filters and only clears the active tab filter', () => {
    expect(billingFilterPatch({ cliente: 'Cliente A' })).toMatchObject({
      cliente: 'Cliente A',
      paginaFacturas: undefined,
      paginaServicios: undefined,
    })
    expect(clearBillingFilters('servicios')).toMatchObject({
      estado: undefined,
      q: undefined,
      desde: undefined,
      hasta: undefined,
      cliente: undefined,
    })
    expect(clearBillingFilters('servicios')).not.toHaveProperty('tipo')
  })
})
