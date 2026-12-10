import { createFileRoute } from '@tanstack/react-router'

import { parseTrafficSearch, TrafficPage } from '@/features/operations'

export const Route = createFileRoute('/trafico')({
  validateSearch: parseTrafficSearch,
  component: TrafficRoute,
})

function TrafficRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <TrafficPage
      search={search}
      onSearch={(next) => {
        void navigate({
          search: (current) => ({ ...current, ...next }),
          replace: true,
          resetScroll: false,
        })
      }}
    />
  )
}
