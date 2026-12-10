import type { ReactNode } from 'react'

import { money } from '@/features/operations'

import { categoryLabels, type Expense } from '../domain/expenses'
import { categoryIcons, ExpenseStatusBadge, longDate } from './expense-primitives'
import { ReceiptThumbs } from './receipt-viewer'

/** Fila compartida por la vista del conductor y la de administración. */
export function ExpenseRow({
  expense,
  meta,
  actions,
  onOpenReceipt,
}: {
  expense: Expense
  /** Texto secundario bajo la descripción (servicio, conductor…). */
  meta: ReactNode
  actions?: ReactNode
  onOpenReceipt: (index: number) => void
}) {
  const Icon = categoryIcons[expense.category]
  return (
    <li
      className={
        actions
          ? 'hover:bg-muted/30 grid gap-2 px-3 py-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center'
          : 'grid gap-2 px-3 py-2'
      }
    >
      <div className="flex min-w-0 items-start gap-3">
        <ReceiptThumbs receipts={expense.receipts.slice(0, 1)} size="sm" onOpen={onOpenReceipt} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-xs font-semibold">
            <Icon size={14} aria-hidden="true" /> {categoryLabels[expense.category]}
          </p>
          <p className="mt-0.5 text-sm font-bold wrap-anywhere">{expense.description}</p>
          <p className="text-muted-foreground mt-0.5 text-xs wrap-anywhere">
            {meta} · {longDate(expense.date)}
            {expense.receipts.length > 1 ? ' · ' + expense.receipts.length + ' fotos' : ''}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className="text-sm font-bold tabular-nums">{money(expense.cents)}</span>
          <ExpenseStatusBadge status={expense.status} />
        </div>
      </div>
      {expense.status === 'rejected' && expense.rejectionReason ? (
        <p className="rounded-md bg-[#fff0f2] px-3 py-2 text-xs text-[#8e2533] sm:col-span-2 sm:row-start-2">
          Motivo del rechazo: {expense.rejectionReason}
        </p>
      ) : null}
      {actions ? (
        <div className="flex flex-wrap items-center justify-end gap-1.5">{actions}</div>
      ) : null}
    </li>
  )
}
