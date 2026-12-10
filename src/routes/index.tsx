import { createFileRoute } from '@tanstack/react-router'

import { InboxPage, type InboxSearch } from '@/features/operations'
export const Route = createFileRoute('/')({
  validateSearch: (input: Record<string, unknown>): InboxSearch => ({
    ref: typeof input.ref === 'string' ? input.ref.slice(0, 32) : undefined,
    q: typeof input.q === 'string' ? input.q.slice(0, 160) : undefined,
    estado:
      input.estado === 'new' ||
      input.estado === 'quotes' ||
      input.estado === 'booked' ||
      input.estado === 'denied'
        ? input.estado
        : undefined,
  }),
  component: InboxRoute,
})
function InboxRoute() {
  const search = Route.useSearch(),
    navigate = Route.useNavigate()
  return (
    <InboxPage
      search={search}
      onSearch={(next) => {
        void navigate({ search: next, replace: true, resetScroll: false })
      }}
    />
  )
}
