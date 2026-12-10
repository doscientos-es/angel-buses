import { createFileRoute } from '@tanstack/react-router'

import { ExpensesPage, parseExpenseView } from '@/features/expenses'

export const Route = createFileRoute('/gastos')({
  validateSearch: parseExpenseView,
  component: ExpensesRoute,
})
function ExpensesRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <ExpensesPage
      view={search}
      onView={(next) => {
        void navigate({
          search: (current) => ({ ...current, ...next }),
          replace: next.pagina === undefined,
          resetScroll: false,
        })
      }}
    />
  )
}
