import { Badge } from '@doscientos/ui'
import { Fuel, ParkingCircle, Receipt, Ticket, Utensils, type LucideIcon } from 'lucide-react'

import type { ExpenseCategory, ExpenseStatus } from '../domain/expenses'
import { statusLabels } from '../domain/expenses'

export const categoryIcons: Record<ExpenseCategory, LucideIcon> = {
  fuel: Fuel,
  tolls: Ticket,
  parking: ParkingCircle,
  meals: Utensils,
  other: Receipt,
}

const variants = { pending: 'warning', approved: 'success', rejected: 'danger' } as const
export function ExpenseStatusBadge({ status }: { status: ExpenseStatus }) {
  return <Badge variant={variants[status]}>{statusLabels[status]}</Badge>
}

const formatter = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
export const longDate = (iso: string) => formatter.format(new Date(iso + 'T12:00:00Z'))
