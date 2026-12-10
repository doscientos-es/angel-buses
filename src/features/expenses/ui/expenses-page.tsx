import { useDemoAuth } from '@/features/access'

import { AdminExpenses } from './admin-expenses'
import { DriverExpenses } from './driver-expenses'

/** Administración ve y valida todos los gastos; cada conductor, solo los suyos. */
export function ExpensesPage({ service }: { service?: string }) {
  const { account } = useDemoAuth()
  if (account?.role === 'admin') return <AdminExpenses />
  if (account?.role === 'driver') return <DriverExpenses initialService={service} />
  return null
}
