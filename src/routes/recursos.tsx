import { createFileRoute } from '@tanstack/react-router'

import { parseResourcesSearch, ResourcesPage } from '@/features/operations'

export const Route = createFileRoute('/recursos')({
  validateSearch: parseResourcesSearch,
  component: ResourcesRoute,
})

function ResourcesRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <ResourcesPage
      search={search}
      onSearch={(patch) => {
        void navigate({
          search: (previous) => ({ ...previous, ...patch }),
          replace: true,
          resetScroll: false,
        })
      }}
    />
  )
}
