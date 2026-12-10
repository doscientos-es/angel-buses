import { createFileRoute } from '@tanstack/react-router'

import { BillingPage } from '@/features/operations'

export const Route = createFileRoute('/facturacion/$ref')({
  validateSearch: (input: Record<string, unknown>) => ({
    doc: typeof input.doc === 'string' ? input.doc.slice(0, 40) : undefined,
    q: typeof input.q === 'string' ? input.q.slice(0, 160) : undefined,
    fecha:
      typeof input.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(input.fecha)
        ? input.fecha
        : undefined,
  }),
  component: FacturacionDetalleRoute,
})

function FacturacionDetalleRoute() {
  const { ref } = Route.useParams()
  const { doc, q, fecha } = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <BillingPage
      refId={ref}
      doc={doc}
      query={q}
      date={fecha}
      detail
      onSearch={() => {}}
      onDocument={(next) => {
        void navigate({ search: (current) => ({ ...current, doc: next }), replace: true })
      }}
    />
  )
}
