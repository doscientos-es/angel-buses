import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { canChange, useDemoAuth } from '@/features/access'
import { useWorkspace } from '@/features/operations'

import { assertNewExpense, type Expense, type NewExpense } from '../domain/expenses'
import { localExpenses } from '../infrastructure/local-expenses'
import { createSampleExpenses } from '../infrastructure/sample-expenses'

export type ReviewDecision = { status: 'approved' } | { status: 'rejected'; reason: string }
type API = {
  /** Solo los gastos que la cuenta actual puede ver: administración, todos; conductor, los suyos. */
  expenses: Expense[]
  loading: boolean
  persistent: boolean
  create: (input: NewExpense) => Expense
  review: (id: string, decision: ReviewDecision) => void
  /** Deshace una aprobación o un rechazo: el gasto vuelve a quedar pendiente. */
  reopen: (id: string) => void
  reset: () => void
}
const ExpensesContext = createContext<API | null>(null)

function storageError(cause: unknown) {
  const full = cause instanceof DOMException && /quota/iu.test(cause.name)
  return new Error(
    full
      ? 'No hay espacio en el navegador para guardar más fotografías. Elimina alguna o prueba con menos justificantes.'
      : 'No se pudo guardar el gasto en este navegador.',
  )
}

export function ExpensesProvider({ children }: { children: ReactNode }) {
  const { account } = useDemoAuth()
  const { workspace } = useWorkspace()
  const [all, setAll] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [persistent, setPersistent] = useState(true)
  const current = useRef(all)
  const replace = (next: Expense[]) => {
    current.current = next
    setAll(next)
  }
  useEffect(() => {
    let loaded: Expense[]
    try {
      loaded = localExpenses.read()
    } catch {
      loaded = createSampleExpenses(Date.now())
      setPersistent(false)
    }
    current.current = loaded
    setAll(loaded)
    setLoading(false)
  }, [])
  /** Guarda primero: si el navegador rechaza la escritura, el estado no cambia. */
  function persist(next: Expense[]) {
    try {
      localExpenses.save(next)
      setPersistent(true)
    } catch (cause) {
      throw storageError(cause)
    }
    replace(next)
  }
  function create(input: NewExpense) {
    const driverId = account?.driverId
    if (!canChange(account, 'expense-create') || account?.role !== 'driver' || !driverId)
      throw new Error('Solo los conductores pueden registrar gastos.')
    const service = workspace.services.find(
      (s) => s.reference === input.serviceRef && s.stage === 'published' && s.driverId === driverId,
    )
    if (!service?.vehicleId) throw new Error('Elige uno de tus servicios publicados.')
    assertNewExpense(input)
    const expense: Expense = {
      ...input,
      description: input.description.trim(),
      id: crypto.randomUUID(),
      driverId,
      vehicleId: service.vehicleId,
      status: 'pending',
      createdAt: Date.now(),
    }
    persist([expense, ...current.current])
    return expense
  }
  function review(id: string, decision: ReviewDecision) {
    if (account?.role !== 'admin') throw new Error('Solo administración puede validar gastos.')
    const old = current.current.find((e) => e.id === id)
    if (!old) throw new Error('No se encontró el gasto.')
    if (old.status !== 'pending') throw new Error('Este gasto ya está validado.')
    const reason = decision.status === 'rejected' ? decision.reason.trim() : ''
    if (decision.status === 'rejected' && reason.length < 3)
      throw new Error('Indica el motivo del rechazo.')
    const next: Expense = {
      ...old,
      status: decision.status,
      reviewedAt: Date.now(),
      reviewedBy: account.name,
      ...(reason ? { rejectionReason: reason } : {}),
    }
    persist(current.current.map((e) => (e === old ? next : e)))
  }
  function reopen(id: string) {
    if (account?.role !== 'admin') throw new Error('Solo administración puede validar gastos.')
    const old = current.current.find((e) => e.id === id)
    if (!old) throw new Error('No se encontró el gasto.')
    if (old.status === 'pending') return
    const { rejectionReason: _reason, reviewedAt: _at, reviewedBy: _by, ...rest } = old
    const next: Expense = { ...rest, status: 'pending' }
    persist(current.current.map((e) => (e === old ? next : e)))
  }
  function reset() {
    if (account?.role !== 'admin') return
    try {
      replace(localExpenses.reset())
      setPersistent(true)
    } catch {
      replace(createSampleExpenses(Date.now()))
      setPersistent(false)
    }
  }
  const expenses = useMemo(
    () =>
      account?.role === 'admin'
        ? all
        : account?.role === 'driver'
          ? all.filter((e) => e.driverId === account.driverId)
          : [],
    [all, account],
  )
  return (
    <ExpensesContext.Provider
      value={{ expenses, loading, persistent, create, review, reopen, reset }}
    >
      {children}
    </ExpensesContext.Provider>
  )
}

export function useExpenses() {
  const api = useContext(ExpensesContext)
  if (!api) throw new Error('No hay gastos disponibles.')
  return api
}
