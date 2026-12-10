import { createFileRoute } from '@tanstack/react-router'

import { InboxPage, parseInboxSearch } from '@/features/operations'

export const Route = createFileRoute('/solicitudes/$ref')({
  validateSearch: parseInboxSearch,
  component: SolicitudRoute,
})

function SolicitudRoute() {
  const { ref } = Route.useParams()
  const search = Route.useSearch()
  return <InboxPage search={{ ...search, ref }} detail onSearch={() => {}} />
}
