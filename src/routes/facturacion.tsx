import { createFileRoute } from '@tanstack/react-router'

import { BillingPage } from '@/features/operations'
export const Route = createFileRoute('/facturacion')({
  validateSearch: (
    input: Record<string, unknown>,
  ): { ref?: string; doc?: string; q?: string; fecha?: string } => ({
    ref: typeof input.ref === 'string' ? input.ref.slice(0, 32) : undefined,
    doc: typeof input.doc === 'string' ? input.doc.slice(0, 40) : undefined,
    q: typeof input.q === 'string' ? input.q.slice(0, 160) : undefined,
    fecha:
      typeof input.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(input.fecha)
        ? input.fecha
        : undefined,
  }),
  component: BillingRoute,
})
function BillingRoute() {
  const { ref, doc, q, fecha } = Route.useSearch(),
    navigate = Route.useNavigate()
  return (
    <BillingPage
      refId={ref}
      doc={doc}
      query={q}
      date={fecha}
      onSearch={(next) => {
        void navigate({
          search: (current) => ({ ...current, ...next }),
          replace: true,
          resetScroll: false,
        })
      }}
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
