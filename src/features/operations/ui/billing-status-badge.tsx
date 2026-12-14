import { Badge } from '@doscientos/ui'

import { billingStatus, billingStatusLabels } from '../domain/billing-list'
import type { Service } from '../domain/operations'

export function BillingStatusBadge({
  service,
  className,
}: {
  service: Service
  className?: string
}) {
  const status = billingStatus(service)
  const variant = status === 'invoiced' ? 'success' : status === 'pending' ? 'outline' : 'warning'
  return (
    <Badge variant={variant} className={className}>
      {billingStatusLabels[status]}
    </Badge>
  )
}
