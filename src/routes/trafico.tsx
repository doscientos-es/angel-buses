import { createFileRoute } from '@tanstack/react-router'

import { TrafficPage } from '@/features/operations'
export const Route = createFileRoute('/trafico')({
  validateSearch: (
    input: Record<string, unknown>,
  ): {
    ref?: string
    fecha?: string
    q?: string
    estado?: 'all' | 'pending' | 'assigned' | 'published'
  } => ({
    ref: typeof input.ref === 'string' ? input.ref.slice(0, 32) : undefined,
    fecha:
      typeof input.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(input.fecha)
        ? input.fecha
        : undefined,
    q: typeof input.q === 'string' ? input.q.slice(0, 160) : undefined,
    estado:
      input.estado === 'pending' || input.estado === 'assigned' || input.estado === 'published'
        ? input.estado
        : 'all',
  }),
  component: TrafficRoute,
})
function TrafficRoute() {
  const search = Route.useSearch(),
    navigate = Route.useNavigate()
  return (
    <TrafficPage
      refId={search.ref}
      date={search.fecha}
      query={search.q}
      stage={search.estado}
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
