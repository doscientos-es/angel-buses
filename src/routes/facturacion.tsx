import { createFileRoute, Navigate, Outlet, useMatch } from '@tanstack/react-router'

import { BillingPage, validateBillingSearch } from '@/features/operations'

export const Route = createFileRoute('/facturacion')({
  validateSearch: validateBillingSearch,
  component: BillingRoute,
})

function BillingRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const detail = useMatch({ from: '/facturacion/$ref', shouldThrow: false })
  if (detail) return <Outlet />
  if (search.ref && !search.tab) {
    return (
      <Navigate
        to="/facturacion/$ref"
        params={{ ref: search.ref }}
        search={{ ...search, ref: undefined, tab: 'servicios' }}
        replace
      />
    )
  }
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
