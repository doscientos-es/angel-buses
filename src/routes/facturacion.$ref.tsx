import { createFileRoute } from '@tanstack/react-router'

import { BillingPage, validateBillingSearch } from '@/features/operations'

export const Route = createFileRoute('/facturacion/$ref')({
  validateSearch: validateBillingSearch,
  component: FacturacionDetalleRoute,
})

function FacturacionDetalleRoute() {
  const { ref } = Route.useParams()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <BillingPage
      refId={ref}
      search={search}
      detail
      onDocument={(next) => {
        void navigate({ search: (current) => ({ ...current, doc: next }), replace: true })
      }}
    />
  )
}
