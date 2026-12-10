import { Badge, PageHeader, PageStack } from '@doscientos/ui'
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

export function StatusBadge({ stage }: { stage: Stage }) {
  const style =
    stage === 'new'
      ? 'bg-[#fff2d6] text-[#754a0c] border-[#f2ddb0]'
      : stage === 'denied'
        ? 'bg-[#fff0f2] text-[#8e2533] border-[#f3cdd3]'
        : stage === 'published' || stage === 'booked'
          ? 'bg-[#e6f4ee] text-[#1e654b] border-[#c6e8d8]'
          : 'bg-accent text-accent-foreground border-transparent'
  return (
    <Badge variant="outline" className={'min-h-5 gap-1 px-1.5 py-0 text-[11px] leading-4 ' + style}>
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
    <div className="border-border bg-background grid min-h-28 place-content-center justify-items-center gap-1.5 rounded-lg border border-dashed p-4 text-center">
      <span className="bg-muted text-muted-foreground grid size-9 place-items-center rounded-lg">
        <BusFront aria-hidden="true" size={19} />
      </span>
      <p className="text-sm font-semibold">{title}</p>
      {children}
    </div>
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
