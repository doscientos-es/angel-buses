import { createFileRoute } from '@tanstack/react-router'

import { ExpensesPage } from '@/features/expenses'

export const Route = createFileRoute('/gastos')({
  validateSearch: (input: Record<string, unknown>): { servicio?: string } => ({
    servicio: typeof input.servicio === 'string' ? input.servicio.slice(0, 32) : undefined,
  }),
  component: ExpensesRoute,
})
function ExpensesRoute() {
  const { servicio } = Route.useSearch()
  return <ExpensesPage service={servicio} />
}
