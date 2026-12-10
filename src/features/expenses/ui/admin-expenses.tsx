import {
  Button,
  Card,
  CardContent,
  SegmentedControl,
  SegmentedControlItem,
  Skeleton,
  toast,
} from '@doscientos/ui'
import { Check } from 'lucide-react'
import { useState } from 'react'

import { EmptyBlock, WorkspacePage, money, useResources, useWorkspace } from '@/features/operations'

import { useExpenses } from '../application/expenses'
import {
  filterExpenses,
  groupTotals,
  totalsOf,
  type Expense,
  type ExpenseFilters,
  type GroupKey,
} from '../domain/expenses'
import { ExpenseFilterBar } from './expense-filters'
import { ExpenseReviewDialog } from './expense-review-dialog'
import { ExpenseRow } from './expense-row'
import { ReceiptViewer } from './receipt-viewer'

const groups: { key: GroupKey; label: string }[] = [
  { key: 'serviceRef', label: 'Servicio' },
  { key: 'vehicleId', label: 'Vehículo' },
  { key: 'driverId', label: 'Conductor' },
]

export function AdminExpenses() {
  const { expenses, loading, review } = useExpenses()
  const { workspace } = useWorkspace()
  const { vehicles, drivers } = useResources()
  const [filters, setFilters] = useState<ExpenseFilters>({})
  const [group, setGroup] = useState<GroupKey>('serviceRef')
  const [reviewId, setReviewId] = useState<string | null>(null)
  const [viewer, setViewer] = useState<{ expense: Expense; index: number } | null>(null)
  const visible = filterExpenses(expenses, filters)
  const totals = totalsOf(visible)
  const names = {
    serviceRef: (id: string) => {
      const s = workspace.services.find((row) => row.reference === id)
      return id + (s ? ' · ' + s.customer : '')
    },
    vehicleId: (id: string) => vehicles.find((v) => v.id === id)?.name ?? id,
    driverId: (id: string) => drivers.find((c) => c.id === id)?.name ?? id,
  }
  function approve(expense: Expense) {
    try {
      review(expense.id, { status: 'approved' })
      toast({ title: 'Gasto aprobado', variant: 'success' })
    } catch (cause) {
      toast({
        title: cause instanceof Error ? cause.message : 'No se pudo aprobar',
        variant: 'error',
      })
    }
  }
  return (
    <WorkspacePage title="Gastos de conductores">
      <ExpenseFilterBar
        filters={filters}
        serviceRefs={[...new Set(expenses.map((e) => e.serviceRef))].sort()}
        onChange={setFilters}
      />
      <dl className="border-border bg-background grid grid-cols-3 divide-x divide-border overflow-hidden rounded-lg border">
        {[
          ['Aprobado', money(totals.approvedCents)],
          ['Pendiente de validar', money(totals.pendingCents)],
          ['Gastos', String(visible.length)],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0 px-3 py-2">
            <dt className="text-muted-foreground text-xs">{label}</dt>
            <dd className="mt-0.5 text-base font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_16rem]">
        {loading ? (
          <Skeleton className="h-40 w-full" aria-label="Cargando gastos" />
        ) : visible.length ? (
          <Card
            variant="flat"
            className="border-border bg-background min-w-0 gap-0 overflow-hidden rounded-lg border py-0"
          >
            <CardContent className="p-0">
              <ul className="divide-border divide-y" aria-label="Gastos">
                {visible.map((expense) => (
                  <ExpenseRow
                    key={expense.id}
                    expense={expense}
                    meta={
                      names.driverId(expense.driverId) +
                      ' · ' +
                      names.serviceRef(expense.serviceRef) +
                      ' · ' +
                      names.vehicleId(expense.vehicleId)
                    }
                    onOpenReceipt={(index) => setViewer({ expense, index })}
                    actions={
                      <>
                        <Button size="sm" variant="outline" onPress={() => setReviewId(expense.id)}>
                          {expense.status === 'pending' ? 'Revisar' : 'Ver detalle'}
                        </Button>
                        {expense.status === 'pending' ? (
                          <Button size="sm" onPress={() => approve(expense)}>
                            <Check size={14} aria-hidden="true" /> Aprobar
                          </Button>
                        ) : null}
                      </>
                    }
                  />
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : (
          <EmptyBlock
            title={expenses.length ? 'Ningún gasto coincide con los filtros' : 'Aún no hay gastos'}
          >
            <p className="text-muted-foreground text-xs">
              {expenses.length
                ? 'Prueba a quitar algún filtro.'
                : 'Los conductores los registran desde su móvil.'}
            </p>
          </EmptyBlock>
        )}
        <Card
          variant="flat"
          className="border-border bg-background min-w-0 gap-0 overflow-hidden rounded-lg border py-0"
        >
          <CardContent className="grid gap-2 p-3">
            <h2 className="text-sm font-semibold">Gastos acumulados</h2>
            <SegmentedControl
              aria-label="Agrupar por"
              value={group}
              onChange={(v) => setGroup(v as GroupKey)}
            >
              {groups.map((g) => (
                <SegmentedControlItem key={g.key} value={g.key}>
                  {g.label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <ul className="divide-border divide-y text-xs">
              {groupTotals(visible, group).map((row) => (
                <li key={row.id} className="grid gap-0.5 py-2">
                  <span className="font-semibold wrap-anywhere">{names[group](row.id)}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {money(row.approvedCents)} aprobado · {money(row.pendingCents)} pendiente ·{' '}
                    {row.count} gastos
                  </span>
                </li>
              ))}
            </ul>
            {!groupTotals(visible, group).length ? (
              <p className="text-muted-foreground text-xs">Sin gastos que sumar.</p>
            ) : null}
          </CardContent>
        </Card>
      </div>
      <ExpenseReviewDialog
        expense={expenses.find((e) => e.id === reviewId) ?? null}
        onClose={() => setReviewId(null)}
      />
      <ReceiptViewer
        receipts={viewer?.expense.receipts ?? []}
        index={viewer?.index ?? null}
        onIndex={(index) => setViewer((v) => (v ? { ...v, index } : v))}
        onClose={() => setViewer(null)}
      />
    </WorkspacePage>
  )
}
