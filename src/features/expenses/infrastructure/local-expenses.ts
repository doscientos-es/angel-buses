import type { Expense } from '../domain/expenses'
import { createSampleExpenses } from './sample-expenses'

export interface ExpenseRepository {
  read(): Expense[]
  /** Lanza si el navegador no tiene espacio o no permite guardar. */
  save(next: Expense[]): void
  reset(): Expense[]
}
const key = 'torres-bus-demo:expenses:v1'
const isExpense = (value: unknown): value is Expense =>
  typeof value === 'object' &&
  value !== null &&
  'id' in value &&
  'receipts' in value &&
  Array.isArray(value.receipts)

export const localExpenses: ExpenseRepository = {
  /** La primera lectura guarda las muestras con una fecha fija, igual que el resto de la demo. */
  read() {
    const raw = localStorage.getItem(key)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.every(isExpense)) return parsed
    }
    return this.reset()
  },
  save(next) {
    localStorage.setItem(key, JSON.stringify(next))
  },
  reset() {
    const initial = createSampleExpenses(Date.now())
    localStorage.setItem(key, JSON.stringify(initial))
    return initial
  },
}
