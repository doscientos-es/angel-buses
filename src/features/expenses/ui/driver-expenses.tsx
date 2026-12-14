import { Button, Card, CardContent, Skeleton } from '@doscientos/ui'
import { Plus, ReceiptText } from 'lucide-react'
import { useState } from 'react'

import { useDemoAuth } from '@/features/access'
import { EmptyBlock, WorkspacePage, shortDate, useWorkspace } from '@/features/operations'

import { useExpenses } from '../application/expenses'
import { queryExpenses, type ExpenseView, type ExpenseViewChange } from '../domain/expense-view'
import type { Expense } from '../domain/expenses'
import { ExpenseFilterBar } from './expense-filters'
import { ExpenseFormDialog } from './expense-form'
import { ExpensePager } from './expense-pager'
import { ExpenseTotals } from './expense-primitives'
import { ExpenseRow } from './expense-row'
import { ReceiptViewer } from './receipt-viewer'

export function DriverExpenses({ view, onView }: { view: ExpenseView; onView: ExpenseViewChange }) {
  const initialService = view.servicio
  const { account } = useDemoAuth()
  const { workspace } = useWorkspace()
  const { expenses, loading, persistent } = useExpenses()
  const services = workspace.services.filter(
    (s) => s.stage === 'published' && s.driverId === account?.driverId,
  )
  const [open, setOpen] = useState(Boolean(initialService))
  const [viewer, setViewer] = useState<{ expense: Expense; index: number } | null>(null)
  const { rows, totals, range } = queryExpenses(
    expenses,
    { ...view, driverId: undefined, vehicleId: undefined },
    (expense) => services.find((s) => s.reference === expense.serviceRef)?.customer ?? '',
  )
  return (
    <WorkspacePage
      title="Mis gastos"
      actions={
        <Button size="lg" isDisabled={!services.length} onPress={() => setOpen(true)}>
          <Plus size={16} aria-hidden="true" /> Registrar gasto
        </Button>
      }
    >
      <div className="grid gap-4">
        {!services.length ? (
          <p role="status" className="text-muted-foreground text-sm">
            Cuando Tráfico te publique un servicio podrás registrar sus gastos.
          </p>
        ) : null}
        {!persistent ? (
          <p role="status" className="text-muted-foreground text-sm">
            Este navegador no guarda los gastos al cerrar.
          </p>
        ) : null}
        <ExpenseTotals totals={totals} count={range.total} />
        {expenses.length ? (
          <ExpenseFilterBar
            driverView
            filters={view}
            serviceRefs={[...new Set(expenses.map((expense) => expense.serviceRef))].sort()}
            onChange={onView}
          />
        ) : null}
        {loading ? (
          <div className="grid gap-2" aria-busy="true" aria-label="Cargando gastos">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : rows.length ? (
          <Card variant="flat" className="border-border bg-background gap-0 rounded-xl border py-0">
            <CardContent className="p-0">
              <ul className="divide-border divide-y" aria-label="Mis gastos">
                {rows.map((expense) => {
                  const service = services.find((s) => s.reference === expense.serviceRef)
                  return (
                    <ExpenseRow
                      key={expense.id}
                      expense={expense}
                      meta={
                        expense.serviceRef +
                        (service
                          ? ' · ' + service.customer + ' · ' + shortDate(service.trip.date)
                          : '')
                      }
                      onOpenReceipt={(index) => setViewer({ expense, index })}
                      wide
                    />
                  )
                })}
              </ul>
              <ExpensePager range={range} onPage={(pagina) => onView({ pagina })} />
            </CardContent>
          </Card>
        ) : expenses.length ? (
          <EmptyBlock title="Ningún gasto coincide con los filtros" />
        ) : (
          <EmptyBlock title="Aún no has registrado gastos">
            <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
              <ReceiptText size={14} aria-hidden="true" /> Pulsa «Registrar gasto» y haz una foto
              del ticket.
            </p>
          </EmptyBlock>
        )}
      </div>
      {open ? (
        <ExpenseFormDialog
          open={open}
          onOpenChange={setOpen}
          services={services}
          initialRef={initialService}
        />
      ) : null}
      <ReceiptViewer
        receipts={viewer?.expense.receipts ?? []}
        index={viewer?.index ?? null}
        onIndex={(index) => setViewer((v) => (v ? { ...v, index } : v))}
        onClose={() => setViewer(null)}
      />
    </WorkspacePage>
  )
}
