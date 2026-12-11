import { Button, ResponsiveDialog, TextareaField, toast } from '@doscientos/ui'
import { X } from 'lucide-react'
import { useState } from 'react'

import { money, simulateLatency } from '@/features/operations'

import { useExpenses } from '../application/expenses'
import type { Expense } from '../domain/expenses'

function RejectBody({ expense, onDone }: { expense: Expense; onDone: () => void }) {
  const { review } = useExpenses()
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  async function reject() {
    if (sending) return
    setSending(true)
    setError('')
    try {
      await simulateLatency('server')
      review(expense.id, { status: 'rejected', reason })
      toast({ title: 'Gasto rechazado', variant: 'warning' })
      onDone()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo rechazar el gasto.')
    } finally {
      setSending(false)
    }
  }
  return (
    <div className="grid gap-4">
      <p className="text-muted-foreground text-sm">
        <strong className="text-foreground font-semibold">{expense.description}</strong> ·{' '}
        {money(expense.cents)}
      </p>
      <TextareaField
        label="Motivo del rechazo"
        placeholder="P. ej. El ticket no es legible; vuelve a hacer la foto."
        description="El conductor lo verá."
        value={reason}
        onChange={setReason}
        maxLength={300}
        errorMessage={error || undefined}
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" isDisabled={sending} onPress={onDone}>
          Cancelar
        </Button>
        <Button
          variant="destructive"
          isPending={sending}
          pendingLabel="Rechazando…"
          onPress={() => void reject()}
        >
          <X size={15} aria-hidden="true" /> Rechazar
        </Button>
      </div>
    </div>
  )
}

/** Rechazo rápido desde la tabla: solo pide el motivo, sin abrir el detalle. */
export function ExpenseRejectDialog({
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
      title="Rechazar gasto"
      size="sm"
    >
      {expense ? <RejectBody key={expense.id} expense={expense} onDone={onClose} /> : null}
    </ResponsiveDialog>
  )
}
