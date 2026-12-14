import { createFileRoute } from '@tanstack/react-router'

import { ClientsPage, parseClientsSearch } from '@/features/operations'

export const Route = createFileRoute('/clientes')({
  validateSearch: parseClientsSearch,
  component: ClientsRoute,
})

function ClientsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <ClientsPage
      search={search}
      onSearch={(next) => void navigate({ search: next, replace: true, resetScroll: false })}
    />
  )
}
