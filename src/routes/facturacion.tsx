import { createFileRoute } from '@tanstack/react-router'

import { BillingPage, validateBillingSearch } from '@/features/operations'

export const Route = createFileRoute('/facturacion')({
  validateSearch: validateBillingSearch,
  component: BillingRoute,
})

function BillingRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <BillingPage
      search={search}
      onSearch={(next) => {
        void navigate({
          search: (current) => ({ ...current, ...next }),
          replace: next.tab === undefined,
          resetScroll: false,
        })
      }}
    />
  )
}
