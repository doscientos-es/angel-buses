import { createFileRoute } from '@tanstack/react-router'

import { InboxPage, parseInboxSearch } from '@/features/operations'
export const Route = createFileRoute('/')({
  validateSearch: parseInboxSearch,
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
