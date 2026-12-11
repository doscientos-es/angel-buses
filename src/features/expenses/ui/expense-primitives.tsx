import { Badge } from '@doscientos/ui'
import { Fuel, ParkingCircle, Receipt, Ticket, Utensils, type LucideIcon } from 'lucide-react'

import { money } from '@/features/operations'

import {
  statusLabels,
  type ExpenseCategory,
  type ExpenseStatus,
  type Totals,
} from '../domain/expenses'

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

/** Colores de la leyenda: los mismos en resúmenes, barras y puntos. */
export const approvedColor = 'bg-[#2e8b66]'
export const pendingColor = 'bg-[#e0a43a]'

/** Resumen de totales con la misma jerarquía en la vista del conductor y en la de administración. */
export function ExpenseTotals({ totals, count }: { totals: Totals; count: number }) {
  const cells = [
    { label: 'Aprobado', value: money(totals.approvedCents), dot: approvedColor },
    {
      label: 'Pendiente de validar',
      short: 'Pendiente',
      value: money(totals.pendingCents),
      dot: pendingColor,
    },
    { label: 'Gastos', value: String(count) },
  ]
  return (
    <dl className="border-border bg-background divide-border grid grid-cols-3 divide-x overflow-hidden rounded-lg border">
      {cells.map(
        ({
          label,
          short,
          value,
          dot,
        }: {
          label: string
          short?: string
          value: string
          dot?: string
        }) => (
          <div key={label} className="min-w-0 px-3 py-2.5">
            <dt className="text-muted-foreground flex items-center gap-1.5 text-xs">
              {dot ? (
                <span aria-hidden="true" className={'size-1.5 shrink-0 rounded-full ' + dot} />
              ) : null}
              {short ? (
                <>
                  <span className="truncate sm:hidden" aria-hidden="true">
                    {short}
                  </span>
                  <span className="max-sm:sr-only sm:truncate">{label}</span>
                </>
              ) : (
                <span className="truncate">{label}</span>
              )}
            </dt>
            <dd className="mt-1 text-base font-bold tabular-nums">{value}</dd>
          </div>
        ),
      )}
    </dl>
  )
}

const formatter = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
export const longDate = (iso: string) => formatter.format(new Date(iso + 'T12:00:00Z'))
