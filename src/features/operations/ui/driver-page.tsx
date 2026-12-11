import { Badge, Card, CardContent, SelectField } from '@doscientos/ui'
import { Link } from '@tanstack/react-router'
import { BusFront, CalendarClock, Receipt, Users } from 'lucide-react'

import { useDemoAuth } from '@/features/access'

import { useWorkspace } from '../application/workspace'
import { shortDate, type Service } from '../domain/operations'
import { EmptyBlock, RouteLabel, TripPin, WorkspacePage } from './operation-primitives'
import { RouteMapPreview } from './route-map-preview'
import { ServiceQrButton } from './service-qr'

function AssignedService({
  service,
  vehicleName,
  canRegisterExpense,
}: {
  service: Service
  vehicleName?: string
  canRegisterExpense: boolean
}) {
  const { customer, reference, trip } = service

  return (
    <Card variant="flat" className="border-border bg-background gap-0 rounded-lg border py-0">
      <CardContent className="grid gap-3 p-3 min-[900px]:grid-cols-[minmax(0,1.1fr)_minmax(14rem,1fr)] sm:p-4">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm font-bold break-words">{customer}</h2>
              <p className="text-muted-foreground mt-1 text-xs tabular-nums">{reference}</p>
            </div>
            <Badge variant="success">Publicado</Badge>
          </div>
          <div className="min-w-0 text-sm font-semibold">
            <TripPin>
              <RouteLabel trip={trip} />
            </TripPin>
          </div>
          <ul className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
            <li className="flex items-center gap-1.5 tabular-nums">
              <CalendarClock size={14} aria-hidden="true" />
              {shortDate(trip.date)} · {trip.departure}–{trip.arrival}
            </li>
            {vehicleName ? (
              <li className="flex items-center gap-1.5">
                <BusFront size={14} aria-hidden="true" /> {vehicleName}
              </li>
            ) : null}
            <li className="flex items-center gap-1.5">
              <Users size={14} aria-hidden="true" /> {trip.passengers} viajeros
            </li>
          </ul>
          <div className="flex flex-wrap items-center gap-x-4">
            <ServiceQrButton reference={reference} />
            {canRegisterExpense ? (
              <Link
                to="/gastos"
                search={{ servicio: reference }}
                className="text-primary hover:bg-muted focus-visible:ring-ring inline-flex min-h-10 items-center gap-1.5 rounded px-2 text-xs font-semibold focus-visible:ring-2"
              >
                <Receipt size={15} aria-hidden="true" /> Registrar gasto
              </Link>
            ) : null}
          </div>
        </div>
        <RouteMapPreview trip={trip} />
      </CardContent>
    </Card>
  )
}

export function DriverPage({
  driverId,
  onDriver,
}: {
  driverId?: string
  onDriver: (id: string) => void
}) {
  const { workspace } = useWorkspace()
  const { drivers: crew, vehicles } = workspace.resources
  const { account } = useDemoAuth()
  const isDriver = account?.role === 'driver'
  const identity = isDriver ? account.driverId : driverId
  const driver = crew.find((item) => item.id === identity) ?? (isDriver ? undefined : crew[0])
  const listed = driver
    ? workspace.services
        .filter((service) => service.stage === 'published' && service.driverId === driver.id)
        .sort((a, b) =>
          (a.trip.date + a.trip.departure).localeCompare(b.trip.date + b.trip.departure),
        )
    : []
  const vehicleNames = new Map(vehicles.map(({ id, name }) => [id, name]))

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
      <div className="grid min-w-0 gap-2.5">
        {listed.map((service) => (
          <AssignedService
            key={service.reference}
            service={service}
            vehicleName={service.vehicleId ? vehicleNames.get(service.vehicleId) : undefined}
            canRegisterExpense={isDriver}
          />
        ))}
        {!listed.length ? <EmptyBlock title="No tienes servicios publicados" /> : null}
      </div>
    </WorkspacePage>
  )
}
