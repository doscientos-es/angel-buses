import { createFileRoute } from '@tanstack/react-router'

import { DriverPage, parseDriverFilter, type DriverFilter } from '@/features/operations'
export const Route = createFileRoute('/conductor')({
  validateSearch: (
    input: Record<string, unknown>,
  ): { conductor?: string; filtro?: DriverFilter } => ({
    conductor: typeof input.conductor === 'string' ? input.conductor.slice(0, 24) : undefined,
    filtro: parseDriverFilter(input.filtro),
  }),
  component: DriverRoute,
})
function DriverRoute() {
  const { conductor, filtro } = Route.useSearch(),
    navigate = Route.useNavigate()
  return (
    <DriverPage
      driverId={conductor}
      filter={filtro}
      onDriver={(id) => {
        void navigate({ search: (prev) => ({ ...prev, conductor: id }), replace: true })
      }}
      onFilter={(next) => {
        void navigate({ search: (prev) => ({ ...prev, filtro: next }), replace: true })
      }}
    />
  )
}
