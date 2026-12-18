import {
  Badge,
  EmptyState,
  EmptyStateMedia,
  EmptyStateTitle,
  PageHeader,
  PageStack,
} from '@doscientos/ui'
import { ArrowRight, BusFront, MapPin } from 'lucide-react'
import type { ReactNode } from 'react'

import { stageLabels, type Stage, type Trip } from '../domain/operations'

export function WorkspacePage({
  title,
  actions,
  detail = false,
  children,
}: {
  title: string
  actions?: ReactNode
  detail?: boolean
  children: ReactNode
}) {
  return (
    <PageStack className={'gap-3 ' + (detail ? 'workspace-detail' : '')}>
      <div className="no-print">
        <PageHeader
          heading={title}
          actions={actions}
          className="gap-y-1 py-0 [&_[data-slot=page-header-title]]:text-xl [&_[data-slot=page-header-title]]:font-bold"
        />
      </div>
      {children}
    </PageStack>
  )
}

const stageVariants = {
  new: 'warning',
  draft: 'secondary',
  quoted: 'secondary',
  denied: 'danger',
  booked: 'success',
  assigned: 'secondary',
  published: 'success',
} as const satisfies Record<Stage, string>

export function StatusBadge({ stage }: { stage: Stage }) {
  return (
    <Badge variant={stageVariants[stage]} className="min-h-5 gap-1 px-1.5 py-0 text-xs leading-4">
      <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
      {stageLabels[stage]}
    </Badge>
  )
}

export function RouteLabel({ trip }: { trip: Trip }) {
  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-1.5">
      <span>{trip.origin || 'Origen por revisar'}</span>
      <ArrowRight aria-hidden="true" size={14} className="text-muted-foreground" />
      <span>{trip.destination || 'Destino por revisar'}</span>
    </span>
  )
}

export function EmptyBlock({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <EmptyState className="bg-background min-h-28 flex-none gap-1.5 rounded-lg p-4">
      <EmptyStateMedia variant="icon" className="mb-0 size-9">
        <BusFront aria-hidden="true" className="size-5" />
      </EmptyStateMedia>
      <EmptyStateTitle className="font-semibold">{title}</EmptyStateTitle>
      {children}
    </EmptyState>
  )
}

export function TripPin({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-start gap-2">
      <MapPin aria-hidden="true" className="text-muted-foreground mt-0.5 shrink-0" size={16} />
      <span>{children}</span>
    </span>
  )
}
