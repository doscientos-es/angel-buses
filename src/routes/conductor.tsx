import { createFileRoute } from '@tanstack/react-router'

import { DriverPage } from '@/features/operations'
export const Route = createFileRoute('/conductor')({
  validateSearch: (input: Record<string, unknown>) => ({
    conductor: typeof input.conductor === 'string' ? input.conductor.slice(0, 24) : undefined,
  }),
  component: DriverRoute,
})
function DriverRoute() {
  const { conductor } = Route.useSearch(),
    navigate = Route.useNavigate()
  return (
    <DriverPage
      driverId={conductor}
      onDriver={(id) => {
        void navigate({ search: { conductor: id }, replace: true })
      }}
    />
  )
}
