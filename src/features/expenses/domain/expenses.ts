export const categories = ['fuel', 'tolls', 'parking', 'meals', 'other'] as const
export type ExpenseCategory = (typeof categories)[number]
export const categoryLabels: Record<ExpenseCategory, string> = {
  fuel: 'Combustible',
  tolls: 'Peajes',
  parking: 'Aparcamiento',
  meals: 'Dietas',
  other: 'Otros',
}
export type ExpenseStatus = 'pending' | 'approved' | 'rejected'
export const statusLabels: Record<ExpenseStatus, string> = {
  pending: 'Pendiente',
  approved: 'Aprobado',
  rejected: 'Rechazado',
}

export type Receipt = { id: string; name: string; mimeType: string; dataUrl: string }
export type Expense = {
  id: string
  driverId: string
  serviceRef: string
  vehicleId: string
  category: ExpenseCategory
  cents: number
  /** Fecha del gasto, `YYYY-MM-DD`. */
  date: string
  description: string
  receipts: Receipt[]
  status: ExpenseStatus
  createdAt: number
  rejectionReason?: string
  reviewedAt?: number
  reviewedBy?: string
  /** Gastos de ejemplo con tickets ficticios. */
  demo?: boolean
}
export type NewExpense = Pick<
  Expense,
  'serviceRef' | 'category' | 'cents' | 'date' | 'description' | 'receipts'
>

export const MAX_RECEIPTS = 6
export const MAX_CENTS = 500_000
export const MAX_DESCRIPTION = 140

export const parseEuros = (raw: string) => Math.round(Number(raw.trim().replace(',', '.')) * 100)

export function assertNewExpense(input: NewExpense) {
  if (!categories.includes(input.category)) throw new Error('Elige una categoría.')
  if (!Number.isSafeInteger(input.cents) || input.cents < 1 || input.cents > MAX_CENTS)
    throw new Error('Introduce un importe entre 0,01 € y 5.000 €.')
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(input.date) || Number.isNaN(Date.parse(input.date)))
    throw new Error('Indica la fecha del gasto.')
  if (!input.description.trim()) throw new Error('Añade una descripción breve.')
  if (input.description.length > MAX_DESCRIPTION)
    throw new Error('La descripción admite hasta ' + MAX_DESCRIPTION + ' caracteres.')
  if (input.receipts.length > MAX_RECEIPTS)
    throw new Error('Puedes adjuntar hasta ' + MAX_RECEIPTS + ' fotografías.')
}

export type ExpenseFilters = {
  driverId?: string
  serviceRef?: string
  vehicleId?: string
  category?: ExpenseCategory
  status?: ExpenseStatus
  from?: string
  to?: string
  q?: string
}

const searchable = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function filterExpenses(
  list: Expense[],
  f: ExpenseFilters,
  searchLabel?: (expense: Expense) => string,
) {
  const tokens = searchable(f.q ?? '')
    .trim()
    .split(/\s+/u)
    .filter(Boolean)
  const matches = (expense: Expense) => {
    if (!tokens.length) return true
    const text = searchable(
      [
        expense.description,
        expense.serviceRef,
        categoryLabels[expense.category],
        statusLabels[expense.status],
        searchLabel?.(expense),
      ].join(' '),
    )
    return tokens.every((token) => text.includes(token))
  }
  return list.filter(
    (e) =>
      (!f.driverId || e.driverId === f.driverId) &&
      (!f.serviceRef || e.serviceRef === f.serviceRef) &&
      (!f.vehicleId || e.vehicleId === f.vehicleId) &&
      (!f.category || e.category === f.category) &&
      (!f.status || e.status === f.status) &&
      (!f.from || e.date >= f.from) &&
      (!f.to || e.date <= f.to) &&
      matches(e),
  )
}

export type Totals = { count: number; approvedCents: number; pendingCents: number }
/** Los rechazados no suman: solo cuentan los aprobados y los pendientes de validar. */
export function totalsOf(list: Expense[]): Totals {
  const sum = (status: ExpenseStatus) =>
    list.filter((e) => e.status === status).reduce((acc, e) => acc + e.cents, 0)
  return {
    count: list.filter((e) => e.status !== 'rejected').length,
    approvedCents: sum('approved'),
    pendingCents: sum('pending'),
  }
}

export type GroupKey = 'serviceRef' | 'vehicleId' | 'driverId'
export function groupTotals(list: Expense[], key: GroupKey) {
  const groups = new Map<string, Expense[]>()
  for (const e of list) groups.set(e[key], [...(groups.get(e[key]) ?? []), e])
  return [...groups]
    .map(([id, rows]) => ({ id, ...totalsOf(rows) }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.approvedCents + b.pendingCents - (a.approvedCents + a.pendingCents))
}
