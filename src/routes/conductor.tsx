import { createFileRoute } from '@tanstack/react-router'

import { DriverPage, parseDriverFilter, type DriverFilter } from '@/features/operations'
export const Route = createFileRoute('/conductor')({
  validateSearch: (
    input: Record<string, unknown>,
  ): { conductor?: string; vehiculo?: string; filtro?: DriverFilter } => ({
    conductor: typeof input.conductor === 'string' ? input.conductor.slice(0, 24) : undefined,
    vehiculo: typeof input.vehiculo === 'string' ? input.vehiculo.slice(0, 24) : undefined,
    filtro: parseDriverFilter(input.filtro),
  }),
  component: DriverRoute,
})
function DriverRoute() {
  const { conductor, vehiculo, filtro } = Route.useSearch(),
    navigate = Route.useNavigate()
  return (
    <DriverPage
      driverId={conductor}
      vehicleId={vehiculo}
      filter={filtro}
      onDriver={(id) => {
        void navigate({
          search: (prev) => ({ ...prev, conductor: id, vehiculo: undefined }),
          replace: true,
        })
      }}
      onVehicle={(id) => {
        void navigate({
          search: (prev) => ({ ...prev, vehiculo: id, conductor: undefined }),
          replace: true,
        })
      }}
      onShowAll={() => {
        void navigate({
          search: (prev) => ({ ...prev, conductor: undefined, vehiculo: undefined }),
          replace: true,
        })
      }}
      onFilter={(next) => {
        void navigate({ search: (prev) => ({ ...prev, filtro: next }), replace: true })
      }}
    />
  )
}
