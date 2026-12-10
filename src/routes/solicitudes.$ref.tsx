import { createFileRoute } from '@tanstack/react-router'

import { InboxPage, type InboxSearch } from '@/features/operations'

export const Route = createFileRoute('/solicitudes/$ref')({
  validateSearch: (input: Record<string, unknown>): InboxSearch => ({
    q: typeof input.q === 'string' ? input.q.slice(0, 160) : undefined,
    estado:
      input.estado === 'new' ||
      input.estado === 'quotes' ||
      input.estado === 'booked' ||
      input.estado === 'denied'
        ? input.estado
        : undefined,
  }),
  component: SolicitudRoute,
})

function SolicitudRoute() {
  const { ref } = Route.useParams()
  const search = Route.useSearch()
  return <InboxPage search={{ ...search, ref }} detail onSearch={() => {}} />
}
