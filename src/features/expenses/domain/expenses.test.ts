import { describe, expect, it } from 'vitest'

import { buildInvoiceDocument, splitVat } from '@/features/operations/domain/invoice-document'
import { invoiceRows, invoicesCsv } from '@/features/operations/domain/invoice-export'
import { createFixture } from '@/features/operations/infrastructure/sample-data'

import { createSampleExpenses } from '../infrastructure/sample-expenses'
import {
  assertNewExpense,
  filterExpenses,
  groupTotals,
  parseEuros,
  totalsOf,
  type NewExpense,
} from './expenses'

const now = Date.now()
const seed = createSampleExpenses(now)
const valid: NewExpense = {
  serviceRef: 'TB-0257',
  category: 'fuel',
  cents: 5000,
  date: '2026-12-18',
  description: 'Repostaje',
  receipts: [],
}

describe('factura en A4', () => {
  it('desglosa el IVA del 10 % sin perder céntimos y fecha el vencimiento a 30 días', () => {
    expect(splitVat(68400)).toEqual({ baseCents: 62182, vatCents: 6218 })
    const service = createFixture(now).services.find((s) => s.reference === 'TB-0258')
    if (!service) throw new Error('Sin servicio')
    const doc = buildInvoiceDocument(service, {
      id: 'TB-0258-F1',
      kind: 'deposit',
      cents: 20520,
      issuedAt: Date.parse('2026-12-10T10:00:00Z'),
    })
    expect(doc.baseCents + doc.vatCents).toBe(doc.totalCents)
    expect(doc).toMatchObject({ issueDate: '2026-12-10', dueDate: '2027-01-09' })
    expect(doc.lines[0]?.description).toContain('Anticipo')
  })
})

describe('exportación de facturas', () => {
  it('genera una fila por factura con importes en coma decimal y sin fórmulas', () => {
    const services = createFixture(now).services.map((s) =>
      s.reference === 'TB-0257'
        ? {
            ...s,
            customer: '=HYPERLINK("x")',
            invoices: [{ id: 'TB-0257-F1', kind: 'single' as const, cents: 51200 }],
          }
        : s,
    )
    const rows = invoiceRows(services)
    const csv = invoicesCsv(rows).split('\r\n')
    expect(csv[0]).toBe(
      '"Factura";"Tipo";"Cliente";"Servicio";"Fecha del servicio";"Trayecto";"Importe EUR"',
    )
    const line = csv.find((l) => l.startsWith('"TB-0257-F1"'))
    expect(line).toContain('"512,00"')
    expect(line).toContain('"\'=HYPERLINK(""x"")"')
    expect(csv).toHaveLength(rows.length + 1)
  })
})

describe('gastos de conductores', () => {
  it('las muestras coinciden con servicios publicados, su vehículo y su conductor', () => {
    const services = createFixture(now).services
    for (const expense of seed) {
      const service = services.find((s) => s.reference === expense.serviceRef)
      expect(service?.stage, expense.id).toBe('published')
      expect(service?.driverId, expense.id).toBe(expense.driverId)
      expect(service?.vehicleId, expense.id).toBe(expense.vehicleId)
      expect(expense.receipts.length, expense.id).toBeGreaterThan(0)
      expect(expense.receipts[0]?.dataUrl).toMatch(/^data:image\/svg\+xml/u)
    }
    expect(new Set(seed.map((e) => e.status))).toEqual(new Set(['pending', 'approved', 'rejected']))
    expect(seed.filter((e) => e.status === 'rejected').every((e) => e.rejectionReason)).toBe(true)
  })
  it('filtra por conductor, servicio, vehículo, categoría, estado y fechas', () => {
    expect(
      filterExpenses(seed, { driverId: 'conductor-02' }).every(
        (e) => e.driverId === 'conductor-02',
      ),
    ).toBe(true)
    expect(filterExpenses(seed, { category: 'fuel', status: 'pending' })).toHaveLength(1)
    expect(filterExpenses(seed, { serviceRef: 'TB-0257', vehicleId: 'flota-01' })).toHaveLength(2)
    expect(filterExpenses(seed, { from: '2026-12-21' }).map((e) => e.serviceRef)).toEqual([
      'TB-0242',
      'TB-0242',
    ])
    expect(filterExpenses(seed, { q: 'lavado' })).toHaveLength(1)
  })
  it('acumula aprobados y pendientes por servicio, vehículo y conductor sin contar rechazados', () => {
    const total = totalsOf(seed)
    expect(total.approvedCents).toBe(6240 + 510 + 2370)
    expect(total.pendingCents).toBe(835 + 1200 + 4890 + 900)
    const byService = groupTotals(seed, 'serviceRef')
    expect(byService.find((g) => g.id === 'TB-0249')).toMatchObject({
      approvedCents: 0,
      pendingCents: 1200,
      count: 1,
    })
    expect(groupTotals(seed, 'driverId').reduce((n, g) => n + g.approvedCents, 0)).toBe(
      total.approvedCents,
    )
    expect(groupTotals(seed, 'vehicleId').length).toBe(4)
  })
  it('valida importe, fecha, descripción y número de fotografías', () => {
    expect(() => assertNewExpense(valid)).not.toThrow()
    expect(() => assertNewExpense({ ...valid, cents: 0 })).toThrow()
    expect(() => assertNewExpense({ ...valid, cents: 600_000 })).toThrow()
    expect(() => assertNewExpense({ ...valid, date: '18/12/2026' })).toThrow()
    expect(() => assertNewExpense({ ...valid, description: '  ' })).toThrow()
    const photo = { id: 'a', name: 'a.jpg', mimeType: 'image/jpeg', dataUrl: 'data:' }
    expect(() => assertNewExpense({ ...valid, receipts: Array(7).fill(photo) })).toThrow()
    expect(parseEuros('12,5')).toBe(1250)
  })
})
