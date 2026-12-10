import {
  categories,
  filterExpenses,
  statusLabels,
  totalsOf,
  type Expense,
  type ExpenseFilters,
  type ExpenseStatus,
} from './expenses'

const sorts = ['fecha-desc', 'fecha-asc', 'importe-desc', 'importe-asc', 'descripcion-asc'] as const
export type ExpenseSort = (typeof sorts)[number]
export type ExpenseView = ExpenseFilters & {
  orden?: ExpenseSort
  pagina?: number
  servicio?: string
}
export type ExpenseViewChange = (next: Partial<ExpenseView>) => void

export const expenseSortOptions: { id: ExpenseSort; label: string }[] = [
  { id: 'fecha-desc', label: 'Más recientes' },
  { id: 'fecha-asc', label: 'Más antiguos' },
  { id: 'importe-desc', label: 'Mayor importe' },
  { id: 'importe-asc', label: 'Menor importe' },
  { id: 'descripcion-asc', label: 'Descripción A–Z' },
]

const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true })
const pageSize = 10

function id(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, 64) : undefined
}

function day(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return
  const parsed = new Date(value + 'T00:00:00Z')
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
    ? value
    : undefined
}

export function parseExpenseView(search: Record<string, unknown>): ExpenseView {
  const category = categories.find((value) => value === search.category)
  const status = (Object.keys(statusLabels) as ExpenseStatus[]).find(
    (value) => value === search.status,
  )
  const page =
    typeof search.pagina === 'string' && /^\d+$/u.test(search.pagina)
      ? Number(search.pagina)
      : search.pagina
  return {
    servicio: id(search.servicio),
    driverId: id(search.driverId),
    serviceRef: id(search.serviceRef),
    vehicleId: id(search.vehicleId),
    category,
    status,
    from: day(search.from),
    to: day(search.to),
    q: typeof search.q === 'string' ? search.q.slice(0, 160) || undefined : undefined,
    orden: sorts.find((value) => value === search.orden),
    pagina: typeof page === 'number' && Number.isSafeInteger(page) && page > 1 ? page : undefined,
  }
}

/** Offline read model. It receives only rows already authorized for the current account. */
export function queryExpenses(
  expenses: Expense[],
  view: ExpenseView,
  searchLabel?: (expense: Expense) => string,
) {
  const matching = filterExpenses(expenses, view, searchLabel)
  const ordered = [...matching].sort((a, b) => {
    const compare =
      view.orden === 'importe-desc'
        ? b.cents - a.cents
        : view.orden === 'importe-asc'
          ? a.cents - b.cents
          : view.orden === 'fecha-asc'
            ? a.date.localeCompare(b.date)
            : view.orden === 'descripcion-asc'
              ? collator.compare(a.description, b.description)
              : b.date.localeCompare(a.date)
    return compare || b.createdAt - a.createdAt || a.id.localeCompare(b.id)
  })
  const total = ordered.length
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(pageCount, Math.max(1, view.pagina ?? 1))
  const start = (page - 1) * pageSize
  return {
    matching,
    totals: totalsOf(matching),
    rows: ordered.slice(start, start + pageSize),
    range: {
      page,
      pageCount,
      first: total ? start + 1 : 0,
      last: Math.min(start + pageSize, total),
      total,
    },
  }
}
