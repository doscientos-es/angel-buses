import { createFileRoute } from '@tanstack/react-router'

import { BillingPage } from '@/features/operations'
export const Route = createFileRoute('/facturacion')({
  validateSearch: (input: Record<string, unknown>): { ref?: string; doc?: string } => ({
    ref: typeof input.ref === 'string' ? input.ref.slice(0, 32) : undefined,
    doc: typeof input.doc === 'string' ? input.doc.slice(0, 40) : undefined,
  }),
  component: BillingRoute,
})
function BillingRoute() {
  const { ref, doc } = Route.useSearch(),
    navigate = Route.useNavigate()
  return (
    <BillingPage
      refId={ref}
      doc={doc}
      onDocument={(next) => {
        void navigate({
          search: ({ ref }) => ({ ref, doc: next }),
          replace: true,
          resetScroll: false,
        })
      }}
    />
  )
}
