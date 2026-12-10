import { createFileRoute } from '@tanstack/react-router'

import { TrafficPage } from '@/features/operations'
export const Route = createFileRoute('/trafico')({
  validateSearch: (input: Record<string, unknown>): { ref?: string; fecha?: string } => ({
    ref: typeof input.ref === 'string' ? input.ref.slice(0, 32) : undefined,
    fecha:
      typeof input.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(input.fecha)
        ? input.fecha
        : undefined,
  }),
  component: TrafficRoute,
})
function TrafficRoute() {
  const { ref, fecha } = Route.useSearch()
  return <TrafficPage refId={ref} date={fecha} />
}
