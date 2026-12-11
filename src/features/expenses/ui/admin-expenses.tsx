import {
  Card,
  CardContent,
  IconButton,
  SegmentedControl,
  SegmentedControlItem,
  Skeleton,
  toast,
} from '@doscientos/ui'
import { Check, FileText, LoaderCircle, RotateCcw, X } from 'lucide-react'
import { useRef, useState } from 'react'

import {
  EmptyBlock,
  WorkspacePage,
  money,
  simulateLatency,
  useResources,
  useWorkspace,
} from '@/features/operations'

import { useExpenses } from '../application/expenses'
import { queryExpenses, type ExpenseView, type ExpenseViewChange } from '../domain/expense-view'
import { groupTotals, type Expense, type GroupKey } from '../domain/expenses'
import { ExpenseFilterBar } from './expense-filters'
import { ExpensePager } from './expense-pager'
import { ExpenseTotals, approvedColor, pendingColor } from './expense-primitives'
import { ExpenseRejectDialog } from './expense-reject-dialog'
import { ExpenseReviewDialog } from './expense-review-dialog'
import { ExpenseRow } from './expense-row'
import { ReceiptViewer } from './receipt-viewer'

const groups: { key: GroupKey; label: string }[] = [
  { key: 'serviceRef', label: 'Servicio' },
  { key: 'vehicleId', label: 'Vehículo' },
  { key: 'driverId', label: 'Conductor' },
]

export function AdminExpenses({ view, onView }: { view: ExpenseView; onView: ExpenseViewChange }) {
  const { expenses, loading, review, reopen } = useExpenses()
  const { workspace } = useWorkspace()
  const { vehicles, drivers } = useResources()
  const [group, setGroup] = useState<GroupKey>('serviceRef')
  const [reviewId, setReviewId] = useState<string | null>(null)
  const [rejectId, setRejectId] = useState<string | null>(null)
  const [approving, setApproving] = useState<string | null>(null)
  const approvalInFlight = useRef(false)
  const [viewer, setViewer] = useState<{ expense: Expense; index: number } | null>(null)
  /** Título y, si aporta algo, referencia secundaria de cada grupo. */
  const names = {
    serviceRef: (id: string): [string, string?] => {
      const s = workspace.services.find((row) => row.reference === id)
      return [s?.customer ?? id, s ? id : undefined]
    },
    vehicleId: (id: string): [string, string?] => [vehicles.find((v) => v.id === id)?.name ?? id],
    driverId: (id: string): [string, string?] => [drivers.find((c) => c.id === id)?.name ?? id],
  }
  const label = (key: GroupKey, id: string) => names[key](id).filter(Boolean).join(' · ')
  const {
    matching: visible,
    rows,
    totals,
    range,
  } = queryExpenses(expenses, view, (expense) =>
    [
      label('driverId', expense.driverId),
      label('serviceRef', expense.serviceRef),
      label('vehicleId', expense.vehicleId),
    ].join(' '),
  )
  const summary = groupTotals(visible, group)
  const peak = Math.max(1, ...summary.map((row) => row.approvedCents + row.pendingCents))
  async function approve(expense: Expense) {
    if (approvalInFlight.current) return
    approvalInFlight.current = true
    setApproving(expense.id)
    try {
      await simulateLatency('server')
      review(expense.id, { status: 'approved' })
      toast({ title: 'Gasto aprobado', variant: 'success' })
    } catch (cause) {
      toast({
        title: cause instanceof Error ? cause.message : 'No se pudo aprobar',
        variant: 'error',
      })
    } finally {
      approvalInFlight.current = false
      setApproving(null)
    }
  }
  /** Por si te equivocas: el gasto vuelve a pendiente y se puede decidir otra vez. */
  function undo(expense: Expense) {
    try {
      reopen(expense.id)
      toast({ title: 'Gasto devuelto a pendiente' })
    } catch (cause) {
      toast({
        title: cause instanceof Error ? cause.message : 'No se pudo cambiar el gasto',
        variant: 'error',
      })
    }
  }
  return (
    <WorkspacePage title="Gastos de conductores">
      <ExpenseFilterBar
        filters={view}
        serviceRefs={[...new Set(expenses.map((e) => e.serviceRef))].sort()}
        onChange={onView}
      />
      <ExpenseTotals totals={totals} count={visible.length} />
      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_20rem] 2xl:grid-cols-[minmax(0,1fr)_23rem]">
        {loading ? (
          <Skeleton className="h-40 w-full" aria-label="Cargando gastos" />
        ) : rows.length ? (
          <Card
            variant="flat"
            className="border-border bg-background min-w-0 gap-0 overflow-hidden rounded-lg border py-0"
          >
            <CardContent className="p-0">
              <ul className="divide-border divide-y" aria-label="Gastos">
                {rows.map((expense) => (
                  <ExpenseRow
                    key={expense.id}
                    expense={expense}
                    meta={
                      label('driverId', expense.driverId) +
                      ' · ' +
                      label('serviceRef', expense.serviceRef) +
                      ' · ' +
                      label('vehicleId', expense.vehicleId)
                    }
                    onOpenReceipt={(index) => setViewer({ expense, index })}
                    actions={
                      <>
                        {expense.status === 'pending' ? (
                          <IconButton
                            label="Rechazar gasto"
                            size="icon-sm"
                            variant="outline"
                            className="size-9 text-[#b42335] hover:bg-[#fff0f2]"
                            isDisabled={approving !== null}
                            onPress={() => setRejectId(expense.id)}
                          >
                            <X size={16} aria-hidden="true" />
                          </IconButton>
                        ) : (
                          <IconButton
                            label="Volver a pendiente"
                            size="icon-sm"
                            variant="ghost"
                            className="text-muted-foreground size-9"
                            onPress={() => undo(expense)}
                          >
                            <RotateCcw size={15} aria-hidden="true" />
                          </IconButton>
                        )}
                        {expense.status === 'pending' ? (
                          <IconButton
                            label={approving === expense.id ? 'Aprobando gasto…' : 'Aprobar gasto'}
                            size="icon-sm"
                            variant="outline"
                            className="size-9 text-[#1f7a4d] hover:bg-[#e8f6ee]"
                            isPending={approving === expense.id}
                            isDisabled={approving !== null && approving !== expense.id}
                            onPress={() => void approve(expense)}
                          >
                            {/* Solo un spinner en lugar del tick: el texto no cabe en el botón. */}
                            {approving === expense.id ? (
                              <LoaderCircle
                                size={16}
                                aria-hidden="true"
                                className="motion-safe:animate-spin"
                              />
                            ) : (
                              <Check size={16} aria-hidden="true" />
                            )}
                          </IconButton>
                        ) : null}
                        {/* El detalle va siempre en el extremo derecho, aunque no haya «Aprobar». */}
                        <IconButton
                          label={
                            expense.status === 'pending' ? 'Revisar gasto' : 'Ver detalle del gasto'
                          }
                          size="icon-sm"
                          variant="ghost"
                          className="size-9"
                          onPress={() => setReviewId(expense.id)}
                        >
                          <FileText size={16} aria-hidden="true" />
                        </IconButton>
                      </>
                    }
                  />
                ))}
              </ul>
              <ExpensePager range={range} onPage={(pagina) => onView({ pagina })} />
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
          <CardContent className="grid gap-4 p-4 xl:p-5">
            <div>
              <h2 className="text-sm font-semibold">Gastos acumulados</h2>
              <p className="text-muted-foreground mt-0.5 text-xs">
                Aprobados y pendientes, sin contar los rechazados.
              </p>
            </div>
            <SegmentedControl
              aria-label="Agrupar gastos por"
              value={group}
              onChange={(v) => setGroup(v as GroupKey)}
              className="grid w-full grid-cols-3 gap-0.5 [&>*]:justify-center [&>*]:px-1 [&>*]:text-xs"
            >
              {groups.map((g) => (
                <SegmentedControlItem key={g.key} value={g.key}>
                  {g.label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <ul className="grid gap-4" aria-label={'Gastos por ' + group}>
              {summary.map((row) => {
                const [title, subtitle] = names[group](row.id)
                const total = row.approvedCents + row.pendingCents
                return (
                  <li key={row.id} className="grid gap-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{title}</p>
                        {subtitle ? (
                          <p className="text-muted-foreground text-[11px] tabular-nums">
                            {subtitle}
                          </p>
                        ) : null}
                      </div>
                      <p className="shrink-0 text-sm font-bold tabular-nums">{money(total)}</p>
                    </div>
                    <div
                      className="bg-muted flex h-1.5 overflow-hidden rounded-full"
                      role="img"
                      aria-label={
                        money(row.approvedCents) +
                        ' aprobado, ' +
                        money(row.pendingCents) +
                        ' pendiente'
                      }
                    >
                      <span
                        className={approvedColor}
                        style={{ width: (row.approvedCents / peak) * 100 + '%' }}
                      />
                      <span
                        className={pendingColor}
                        style={{ width: (row.pendingCents / peak) * 100 + '%' }}
                      />
                    </div>
                    <p className="text-muted-foreground flex flex-wrap gap-x-3 text-[11px] tabular-nums">
                      <span className="flex items-center gap-1">
                        <span
                          aria-hidden="true"
                          className={'size-1.5 rounded-full ' + approvedColor}
                        />
                        {money(row.approvedCents)} aprobado
                      </span>
                      <span className="flex items-center gap-1">
                        <span
                          aria-hidden="true"
                          className={'size-1.5 rounded-full ' + pendingColor}
                        />
                        {money(row.pendingCents)} pendiente
                      </span>
                      <span>
                        {row.count} {row.count === 1 ? 'gasto' : 'gastos'}
                      </span>
                    </p>
                  </li>
                )
              })}
            </ul>
            {!summary.length ? (
              <p className="text-muted-foreground text-xs">Sin gastos que sumar.</p>
            ) : null}
          </CardContent>
        </Card>
      </div>
      <ExpenseRejectDialog
        expense={expenses.find((e) => e.id === rejectId) ?? null}
        onClose={() => setRejectId(null)}
      />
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
