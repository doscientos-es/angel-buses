import { Button, ResponsiveDialog, TextareaField, toast } from '@doscientos/ui'
import { Check, RotateCcw, X } from 'lucide-react'
import { useState } from 'react'

import { money, simulateLatency, useResources } from '@/features/operations'

import { useExpenses } from '../application/expenses'
import { categoryLabels, type Expense } from '../domain/expenses'
import { ExpenseStatusBadge, longDate } from './expense-primitives'
import { ReceiptThumbs, ReceiptViewer } from './receipt-viewer'

function ReviewBody({ expense, onDone }: { expense: Expense; onDone: () => void }) {
  const { review, reopen } = useExpenses()
  const { drivers: crew, vehicles: vehicleFleet } = useResources()
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [deciding, setDeciding] = useState<'approved' | 'rejected' | null>(null)
  const [viewer, setViewer] = useState<number | null>(null)
  const pending = expense.status === 'pending'
  async function decide(status: 'approved' | 'rejected') {
    if (deciding) return
    setDeciding(status)
    setError('')
    try {
      await simulateLatency('server')
      review(expense.id, status === 'approved' ? { status } : { status, reason })
      toast({
        title: status === 'approved' ? 'Gasto aprobado' : 'Gasto rechazado',
        variant: status === 'approved' ? 'success' : 'warning',
      })
      onDone()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo validar el gasto.')
    } finally {
      setDeciding(null)
    }
  }
  const rows: [string, string][] = [
    ['Conductor', crew.find((c) => c.id === expense.driverId)?.name ?? expense.driverId],
    ['Servicio', expense.serviceRef],
    ['Vehículo', vehicleFleet.find((v) => v.id === expense.vehicleId)?.name ?? expense.vehicleId],
    ['Categoría', categoryLabels[expense.category]],
    ['Fecha', longDate(expense.date)],
    ['Importe', money(expense.cents)],
  ]
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 text-sm font-bold wrap-anywhere">{expense.description}</p>
        <ExpenseStatusBadge status={expense.status} />
      </div>
      <dl className="bg-muted/70 grid grid-cols-2 gap-3 rounded-lg p-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-muted-foreground text-xs">{label}</dt>
            <dd className="mt-0.5 font-semibold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-2">
        <h3 className="text-sm font-semibold">Justificantes</h3>
        {expense.receipts.length ? (
          <ReceiptThumbs receipts={expense.receipts} onOpen={setViewer} />
        ) : (
          <p className="text-muted-foreground text-xs">El conductor no adjuntó fotografías.</p>
        )}
      </div>
      {pending ? (
        <>
          <TextareaField
            label="Motivo del rechazo"
            placeholder="P. ej. El ticket no es legible; vuelve a hacer la foto."
            description="Obligatorio solo si rechazas el gasto. El conductor lo verá."
            value={reason}
            onChange={setReason}
            maxLength={300}
            errorMessage={error || undefined}
          />
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="outline"
              isPending={deciding === 'rejected'}
              pendingLabel="Rechazando…"
              isDisabled={deciding === 'approved'}
              onPress={() => void decide('rejected')}
            >
              <X size={15} aria-hidden="true" /> Rechazar
            </Button>
            <Button
              isPending={deciding === 'approved'}
              pendingLabel="Aprobando…"
              isDisabled={deciding === 'rejected'}
              onPress={() => void decide('approved')}
            >
              <Check size={15} aria-hidden="true" /> Aprobar
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-muted-foreground min-w-0 flex-1 text-xs">
            {expense.status === 'approved' ? 'Aprobado' : 'Rechazado'} por{' '}
            {expense.reviewedBy ?? 'administración'}.
            {expense.rejectionReason ? ' Motivo: ' + expense.rejectionReason : ''}
          </p>
          {/* Por si hubo un error: vuelve a pendiente y se puede decidir de nuevo aquí mismo. */}
          <Button
            variant="outline"
            size="sm"
            onPress={() => {
              try {
                reopen(expense.id)
                toast({ title: 'Gasto devuelto a pendiente' })
              } catch (cause) {
                setError(cause instanceof Error ? cause.message : 'No se pudo cambiar el gasto.')
              }
            }}
          >
            <RotateCcw size={14} aria-hidden="true" /> Cambiar decisión
          </Button>
        </div>
      )}
      <ReceiptViewer
        receipts={expense.receipts}
        index={viewer}
        onIndex={setViewer}
        onClose={() => setViewer(null)}
      />
    </div>
  )
}

export function ExpenseReviewDialog({
  expense,
  onClose,
}: {
  expense: Expense | null
  onClose: () => void
}) {
  return (
    <ResponsiveDialog
      open={Boolean(expense)}
      onOpenChange={(open) => !open && onClose()}
      title="Revisar gasto"
      size="md"
    >
      {expense ? <ReviewBody key={expense.id} expense={expense} onDone={onClose} /> : null}
    </ResponsiveDialog>
  )
}
