import { Badge, Card, CardContent, SelectField } from '@doscientos/ui'
import { Link } from '@tanstack/react-router'
import { BusFront, CalendarClock, ExternalLink, Receipt, Users } from 'lucide-react'

import { useDemoAuth } from '@/features/access'

import { useWorkspace } from '../application/workspace'
import { shortDate } from '../domain/operations'
import { EmptyBlock, RouteLabel, TripPin, WorkspacePage } from './operation-primitives'
import { RouteMapToggle } from './route-map'

export function DriverPage({
  driverId,
  onDriver,
}: {
  driverId?: string
  onDriver: (id: string) => void
}) {
  const { workspace } = useWorkspace()
  const { drivers: crew, vehicles: vehicleFleet } = workspace.resources
  const { account } = useDemoAuth()
  const identity = account?.role === 'driver' ? account.driverId : driverId
  const driver = crew.find((item) => item.id === identity) ?? crew[0]
  const listed = workspace.services
    .filter((s) => s.stage === 'published' && s.driverId === driver?.id)
    .sort((a, b) => (a.trip.date + a.trip.departure).localeCompare(b.trip.date + b.trip.departure))
  return (
    <WorkspacePage
      title="Servicios asignados"
      actions={
        account?.role === 'admin' ? (
          <SelectField
            label="Conductor"
            items={crew}
            getItemKey={(item) => item.id}
            getItemLabel={(item) => item.name}
            value={driver?.id ?? ''}
            onChange={(id) => {
              if (typeof id === 'string') onDriver(id)
            }}
          />
        ) : null
      }
    >
      <div className="grid max-w-xl gap-3">
        {account?.role === 'admin' ? (
          <p className="text-muted-foreground text-xs">Servicios publicados para {driver?.name}.</p>
        ) : null}
        {listed.map((s) => (
          <Card
            key={s.reference}
            variant="flat"
            className="border-border bg-background gap-0 rounded-xl border py-0"
          >
            <CardContent className="grid gap-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-muted-foreground text-xs">{s.reference}</p>
                  <h2 className="mt-1 text-lg font-bold">{s.customer}</h2>
                </div>
                <Badge variant="success">Publicado</Badge>
              </div>
              <p className="text-sm font-semibold">
                <TripPin>
                  <RouteLabel trip={s.trip} />
                </TripPin>
              </p>
              <RouteMapToggle trip={s.trip} />
              {s.trip.origin.trim() && s.trip.destination.trim() ? (
                <a
                  href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(s.trip.origin)}&destination=${encodeURIComponent(s.trip.destination)}&travelmode=driving`}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-primary text-primary-foreground flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold"
                >
                  <ExternalLink size={16} aria-hidden="true" /> Abrir en Google Maps
                </a>
              ) : null}
              <ul className="border-border grid gap-2 border-t pt-3 text-[13px]">
                <li className="flex items-center gap-2">
                  <CalendarClock size={17} aria-hidden="true" />
                  {shortDate(s.trip.date)} · {s.trip.departure}–{s.trip.arrival}
                </li>
                <li className="flex items-center gap-2">
                  <BusFront size={17} aria-hidden="true" />
                  {vehicleFleet.find((v) => v.id === s.vehicleId)?.name}
                </li>
                <li className="flex items-center gap-2">
                  <Users size={17} aria-hidden="true" />
                  {s.trip.passengers} viajeros
                </li>
              </ul>
              {account?.role === 'driver' ? (
                <Link
                  to="/gastos"
                  search={{ servicio: s.reference }}
                  className="border-border text-primary flex min-h-11 items-center justify-center gap-2 rounded-lg border text-sm font-semibold"
                >
                  <Receipt size={17} aria-hidden="true" /> Registrar gasto de este servicio
                </Link>
              ) : null}
            </CardContent>
          </Card>
        ))}
        {!listed.length ? <EmptyBlock title="No tienes servicios publicados" /> : null}
      </div>
    </WorkspacePage>
  )
}
