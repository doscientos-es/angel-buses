import { describe, expect, it } from 'vitest'

import { parseExpenseView, queryExpenses } from './expense-view'
import type { Expense } from './expenses'

const expenses: Expense[] = Array.from({ length: 22 }, (_, index) => ({
  id: 'expense-' + String(index + 1).padStart(2, '0'),
  driverId: 'conductor-' + (index % 2),
  serviceRef: 'TB-' + (25 + index),
  vehicleId: 'flota-01',
  category: index % 2 === 0 ? 'fuel' : 'parking',
  cents: (index + 1) * 100,
  date: index < 11 ? '2026-12-10' : '2026-12-11',
  description: index % 2 === 0 ? 'Repostaje rápido' : 'Justificante autopista',
  receipts: [],
  status: index % 2 === 0 ? 'pending' : 'approved',
  createdAt: index,
}))

describe('vista de gastos', () => {
  it('valida la URL sin perder el servicio del formulario del conductor', () => {
    expect(
      parseExpenseView({
        servicio: 'TB-0257',
        from: '2026-02-31',
        to: '2026-12-11',
        category: 'no-existe',
        status: 'pending',
        orden: 'importe-asc',
        pagina: '12',
        q: 'a'.repeat(200),
      }),
    ).toMatchObject({
      servicio: 'TB-0257',
      from: undefined,
      to: '2026-12-11',
      category: undefined,
      status: 'pending',
      orden: 'importe-asc',
      pagina: 12,
      q: 'a'.repeat(160),
    })
    expect(parseExpenseView({ orden: 'no-existe', pagina: -1 })).toMatchObject({
      orden: undefined,
      pagina: undefined,
    })
  })

  it('filtra antes de ordenar y paginar y calcula los totales con toda la búsqueda', () => {
    const result = queryExpenses(
      expenses,
      { q: 'garcia rapido', status: 'pending', orden: 'importe-asc', pagina: 2 },
      () => 'Marta García',
    )
    expect(result.range).toEqual({ page: 2, pageCount: 2, first: 11, last: 11, total: 11 })
    expect(result.rows.map((row) => row.cents)).toEqual([2100])
    expect(result.totals).toEqual({ count: 11, pendingCents: 12100, approvedCents: 0 })
    expect(result.matching).toHaveLength(11)
  })

  it('ajusta páginas inexistentes y mantiene un desempate estable por alta e ID', () => {
    const result = queryExpenses(expenses, { pagina: 99 })
    expect(result.range).toMatchObject({ page: 3, total: 22, first: 21, last: 22 })
    expect(result.rows.map((row) => row.id)).toEqual(['expense-02', 'expense-01'])
    expect(queryExpenses(expenses, { q: 'sin coincidencias', pagina: 30 }).range).toEqual({
      page: 1,
      pageCount: 1,
      first: 0,
      last: 0,
      total: 0,
    })
    expect(expenses[0]?.id).toBe('expense-01')
  })
})
