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
  wide = false,
}: {
  expense: Expense
  /** Texto secundario bajo la descripción (servicio, conductor…). */
  meta: ReactNode
  actions?: ReactNode
  onOpenReceipt: (index: number) => void
  /**
   * Página a todo el ancho: desde `xl` el servicio y la fecha pasan a columnas propias
   * en lugar de ir en la línea de detalle.
   */
  wide?: boolean
}) {
  const Icon = categoryIcons[expense.category]
  const photos = expense.receipts.length
  const detail =
    meta + ' · ' + longDate(expense.date) + (photos > 1 ? ' · ' + photos + ' fotos' : '')
  /*
   * Rejilla de columnas fijas: importe, estado y acciones quedan alineados fila a fila.
   * En móvil, miniatura + texto + importe arriba y estado + acciones debajo.
   */
  return (
    <li
      className={
        'hover:bg-muted/30 grid items-center gap-x-3 gap-y-2 px-4 py-3 ' +
        'grid-cols-[2.75rem_minmax(0,1fr)_auto] ' +
        (actions
          ? 'sm:grid-cols-[2.75rem_minmax(0,1fr)_5.5rem_7.25rem_7.5rem]'
          : 'sm:grid-cols-[2.75rem_minmax(0,1fr)_5.5rem_7.25rem]') +
        (wide && !actions
          ? ' xl:grid-cols-[2.75rem_minmax(0,1.2fr)_minmax(0,1fr)_9rem_6rem_7.25rem] xl:gap-x-6'
          : '')
      }
    >
      <div className="self-center">
        <ReceiptThumbs receipts={expense.receipts.slice(0, 1)} size="sm" onOpen={onOpenReceipt} />
      </div>
      <div className="min-w-0">
        <p className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
          <Icon size={13} aria-hidden="true" className="shrink-0" />
          {categoryLabels[expense.category]}
        </p>
        <p className="mt-0.5 truncate text-sm leading-5 font-semibold">{expense.description}</p>
        <p
          className={'text-muted-foreground mt-0.5 truncate text-xs' + (wide ? ' xl:hidden' : '')}
          title={detail}
        >
          {detail}
        </p>
      </div>
      {wide && !actions ? (
        <>
          <p className="text-muted-foreground hidden truncate text-sm xl:block">{meta}</p>
          <p className="text-muted-foreground hidden text-sm xl:block">
            {longDate(expense.date)}
            {photos > 1 ? ' · ' + photos + ' fotos' : ''}
          </p>
        </>
      ) : null}
      <span className="text-right text-sm font-bold tabular-nums sm:text-base">
        {money(expense.cents)}
      </span>
      <div className="col-start-2 row-start-2 sm:col-start-auto sm:row-start-auto">
        <ExpenseStatusBadge status={expense.status} />
      </div>
      {actions ? (
        <div className="col-start-3 row-start-2 flex items-center justify-end gap-1.5 sm:col-start-auto sm:row-start-auto">
          {actions}
        </div>
      ) : null}
      {expense.status === 'rejected' && expense.rejectionReason ? (
        <p className="col-span-full rounded-md bg-[#fff0f2] px-3 py-2 text-xs text-[#8e2533] sm:col-start-2">
          Motivo del rechazo: {expense.rejectionReason}
        </p>
      ) : null}
    </li>
  )
}
