import { createFileRoute } from '@tanstack/react-router'

import { LoginPage } from '@/features/access'
import { useResources } from '@/features/operations'

export const Route = createFileRoute('/login')({ component: LoginRoute })
function LoginRoute() {
  return <LoginPage drivers={useResources().drivers} />
}
