import { useDemoAuth } from '@/features/access'

import type { ExpenseView, ExpenseViewChange } from '../domain/expense-view'
import { AdminExpenses } from './admin-expenses'
import { DriverExpenses } from './driver-expenses'

/** Administración ve y valida todos los gastos; cada conductor, solo los suyos. */
export function ExpensesPage({ view, onView }: { view: ExpenseView; onView: ExpenseViewChange }) {
  const { account } = useDemoAuth()
  if (account?.role === 'admin') return <AdminExpenses view={view} onView={onView} />
  if (account?.role === 'driver')
    return <DriverExpenses key={view.servicio ?? ''} view={view} onView={onView} />
  return null
}
