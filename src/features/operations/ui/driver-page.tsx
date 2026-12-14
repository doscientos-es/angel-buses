import {
  Badge,
  Card,
  CardContent,
  SegmentedControl,
  SegmentedControlItem,
  SelectField,
} from '@doscientos/ui'
import { Link } from '@tanstack/react-router'
import { BusFront, Receipt, UserRound, Users } from 'lucide-react'
import { useMemo } from 'react'

import { useDemoAuth } from '@/features/access'

import { useWorkspace } from '../application/workspace'
import {
  daysUntilLabel,
  driverAgenda,
  driverFilterLabels,
  driverFilters,
  isPending,
  type AgendaNow,
  type DriverFilter,
} from '../domain/driver-agenda'
import { shortDate, type Service } from '../domain/operations'
import { calendarNowMinutes, calendarToday } from '../domain/traffic-calendar'
import { EmptyBlock, WorkspacePage } from './operation-primitives'
import { RouteMapPreview } from './route-map-preview'
import { ServiceQrButton } from './service-qr'

const dayParts = new Intl.DateTimeFormat('es-ES', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})
/** Día de la semana, número y mes de una fecha `YYYY-MM-DD` para el bloque de fecha. */
function dateTile(date: string) {
  const parts = dayParts.formatToParts(new Date(date + 'T12:00:00Z'))
  const part = (type: string) => parts.find((p) => p.type === type)?.value.replace('.', '') ?? ''
  return { weekday: part('weekday'), day: part('day'), month: part('month') }
}

const chip =
  'bg-muted text-foreground/80 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium'
const actionClass =
  'border-border text-primary hover:bg-muted focus-visible:ring-ring inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold outline-none focus-visible:ring-2'

function AssignedService({
  service,
  vehicleName,
  driverName,
  canRegisterExpense,
  isNext,
  now,
}: {
  service: Service
  vehicleName?: string
  /** Se muestra al filtrar por vehículo, para saber quién lo conduce. */
  driverName?: string
  canRegisterExpense: boolean
  isNext: boolean
  now: AgendaNow
}) {
  const { customer, reference, trip } = service
  const pending = isPending(service, now)
  const tile = dateTile(trip.date)

  return (
    <Card
      variant="flat"
      className={
        'bg-background gap-0 rounded-xl border py-0 transition-shadow hover:shadow-sm ' +
        (isNext ? 'border-primary ring-primary/15 ring-2' : 'border-border') +
        (pending ? '' : ' opacity-75')
      }
    >
      <CardContent className="grid gap-4 p-3 min-[900px]:grid-cols-[minmax(0,1.1fr)_minmax(14rem,1fr)] sm:p-4">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex items-start gap-3">
            <div
              className={
                'grid w-14 shrink-0 justify-items-center rounded-lg border py-1.5 leading-none ' +
                (isNext
                  ? 'border-primary/30 bg-accent text-accent-foreground'
                  : 'border-border bg-muted/50')
              }
              aria-hidden="true"
            >
              <span className="text-[11px] font-semibold uppercase">{tile.weekday}</span>
              <span className="mt-1 text-xl font-bold tabular-nums">{tile.day}</span>
              <span className="text-muted-foreground mt-0.5 text-[11px] uppercase">
                {tile.month}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-base leading-tight font-bold break-words">{customer}</h2>
                  <p className="text-muted-foreground mt-1 text-xs tabular-nums">
                    {reference}
                    <span className="sr-only"> · {shortDate(trip.date)}</span>
                  </p>
                </div>
                {isNext ? (
                  <Badge variant="info">Siguiente · {daysUntilLabel(trip.date, now.date)}</Badge>
                ) : pending ? (
                  <Badge variant="success">Publicado</Badge>
                ) : (
                  <Badge variant="neutral">Realizado</Badge>
                )}
              </div>
            </div>
          </div>
          {/* Trayecto en vertical: salida arriba y llegada abajo, unidas por una línea. */}
          <ol className="relative grid gap-3 pl-6 text-sm" aria-label="Trayecto">
            <span
              aria-hidden="true"
              className="bg-border absolute top-2 bottom-2 left-[7px] w-0.5 rounded-full"
            />
            <li className="relative">
              <span
                aria-hidden="true"
                className="border-primary bg-background absolute top-1 -left-6 size-4 rounded-full border-[3px]"
              />
              <span className="text-muted-foreground block text-xs tabular-nums">
                Salida · {trip.departure}
              </span>
              <span className="font-semibold">{trip.origin || 'Origen por revisar'}</span>
            </li>
            <li className="relative">
              <span
                aria-hidden="true"
                className="bg-primary absolute top-1 -left-6 size-4 rounded-full"
              />
              <span className="text-muted-foreground block text-xs tabular-nums">
                Llegada · {trip.arrival}
              </span>
              <span className="font-semibold">{trip.destination || 'Destino por revisar'}</span>
            </li>
          </ol>
          <ul className="flex flex-wrap items-center gap-1.5">
            {driverName ? (
              <li className={chip}>
                <UserRound size={13} aria-hidden="true" /> {driverName}
              </li>
            ) : null}
            {vehicleName ? (
              <li className={chip}>
                <BusFront size={13} aria-hidden="true" /> {vehicleName}
              </li>
            ) : null}
            <li className={chip + ' tabular-nums'}>
              <Users size={13} aria-hidden="true" /> {trip.passengers} viajeros
            </li>
          </ul>
          <div className="border-border mt-auto flex flex-wrap items-center gap-2 border-t pt-3">
            <ServiceQrButton reference={reference} className={actionClass} />
            {canRegisterExpense ? (
              <Link to="/gastos" search={{ servicio: reference }} className={actionClass}>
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

const emptyTitles: Record<DriverFilter, string> = {
  next: 'No tienes ningún servicio pendiente',
  upcoming: 'No tienes servicios pendientes',
  week: 'No tienes servicios en los próximos 7 días',
  done: 'Aún no has realizado ningún servicio',
  all: 'No tienes servicios publicados',
}

function agendaNow(): AgendaNow {
  const minutes = calendarNowMinutes()
  const pad = (n: number) => String(n).padStart(2, '0')
  return { date: calendarToday(), time: pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60) }
}

function FilterChips({
  value,
  counts,
  onChange,
}: {
  value: DriverFilter
  counts: Record<DriverFilter, number>
  onChange: (filter: DriverFilter) => void
}) {
  return (
    <fieldset className="grid w-full min-w-0 grid-cols-3 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:gap-2">
      <legend className="sr-only">Filtrar servicios</legend>
      {driverFilters.map((id) => (
        <label
          key={id}
          className="border-border text-muted-foreground hover:bg-muted hover:text-foreground has-[:checked]:border-primary has-[:checked]:bg-accent has-[:checked]:text-accent-foreground has-[:focus-visible]:outline-primary inline-flex h-9 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-2 text-xs font-semibold whitespace-nowrap transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 sm:px-3"
        >
          {/* oxlint-disable-next-line react/forbid-elements -- radio nativo oculto: el chip es su label */}
          <input
            type="radio"
            name="driver-filter"
            value={id}
            checked={value === id}
            onChange={() => onChange(id)}
            className="sr-only"
          />
          {id === 'week' ? (
            <>
              <span className="sm:hidden">7 días</span>
              <span className="max-sm:hidden">{driverFilterLabels[id]}</span>
            </>
          ) : (
            driverFilterLabels[id]
          )}
          {id === 'next' ? null : (
            <span className="bg-muted text-muted-foreground rounded-full px-1.5 text-xs tabular-nums">
              {counts[id]}
            </span>
          )}
        </label>
      ))}
    </fieldset>
  )
}

export function DriverPage({
  driverId,
  vehicleId,
  filter = 'upcoming',
  onDriver,
  onVehicle,
  onShowAll,
  onFilter,
}: {
  driverId?: string
  /** Solo administración: con un vehículo elegido se listan sus servicios en vez de los de un conductor. */
  vehicleId?: string
  filter?: DriverFilter
  onDriver: (id: string) => void
  onVehicle: (id: string) => void
  /** Solo administración: vuelve a la vista de todos los servicios. */
  onShowAll: () => void
  onFilter: (filter: DriverFilter) => void
}) {
  const { workspace } = useWorkspace()
  const { drivers: crew, vehicles } = workspace.resources
  const { account } = useDemoAuth()
  const isDriver = account?.role === 'driver'
  const identity = isDriver ? account.driverId : driverId
  const isAdmin = account?.role === 'admin'
  const vehicle = isAdmin ? vehicles.find((item) => item.id === vehicleId) : undefined
  const byVehicle = Boolean(vehicle)
  const picked = crew.find((item) => item.id === identity)
  // Administración ve por defecto los servicios de todos; otros perfiles, un conductor.
  const showAll = isAdmin && !vehicle && !picked
  const driver = picked ?? (isDriver || showAll ? undefined : crew[0])
  const now = useMemo(() => agendaNow(), [])
  const assigned = workspace.services.filter(
    (service) =>
      service.stage === 'published' &&
      (showAll ||
        (vehicle ? service.vehicleId === vehicle.id : !!driver && service.driverId === driver.id)),
  )
  const driverNames = new Map(crew.map(({ id, name }) => [id, name]))
  const { next, lists } = driverAgenda(assigned, now)
  const listed = lists[filter]
  const counts = Object.fromEntries(driverFilters.map((id) => [id, lists[id].length])) as Record<
    DriverFilter,
    number
  >
  const vehicleNames = new Map(vehicles.map(({ id, name }) => [id, name]))

  return (
    <WorkspacePage title="Servicios asignados">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {isAdmin ? (
          <div className="border-border bg-background grid w-full gap-2 rounded-xl border p-1.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <SegmentedControl
              aria-label="Ver servicios por"
              className="grid w-full grid-cols-3 sm:flex sm:w-auto [&>*]:justify-center"
              value={showAll ? 'all' : byVehicle ? 'vehicle' : 'driver'}
              onChange={(value) => {
                if (value === 'all') onShowAll()
                if (value === 'vehicle' && !byVehicle && vehicles[0]) onVehicle(vehicles[0].id)
                if (value === 'driver' && (byVehicle || showAll)) onDriver(crew[0]?.id ?? '')
              }}
            >
              <SegmentedControlItem value="all">Todos</SegmentedControlItem>
              <SegmentedControlItem value="driver">Conductor</SegmentedControlItem>
              <SegmentedControlItem value="vehicle">Vehículo</SegmentedControlItem>
            </SegmentedControl>
            {showAll ? null : vehicle ? (
              <SelectField
                className="w-full sm:w-64"
                aria-label="Vehículo"
                items={vehicles}
                getItemKey={(item) => item.id}
                getItemLabel={(item) => item.name + ' · ' + item.plate}
                value={vehicle.id}
                onChange={(id) => {
                  if (typeof id === 'string') onVehicle(id)
                }}
              />
            ) : (
              <SelectField
                className="w-full sm:w-64"
                aria-label="Conductor"
                items={crew}
                getItemKey={(item) => item.id}
                getItemLabel={(item) => item.name}
                value={driver?.id ?? ''}
                onChange={(id) => {
                  if (typeof id === 'string') onDriver(id)
                }}
              />
            )}
          </div>
        ) : null}
        <FilterChips value={filter} counts={counts} onChange={onFilter} />
      </div>
      <div className="grid min-w-0 gap-2.5">
        {listed.map((service) => (
          <AssignedService
            key={service.reference}
            service={service}
            vehicleName={
              !byVehicle && service.vehicleId ? vehicleNames.get(service.vehicleId) : undefined
            }
            driverName={
              (byVehicle || showAll) && service.driverId
                ? driverNames.get(service.driverId)
                : undefined
            }
            canRegisterExpense={isDriver}
            isNext={service.reference === next?.reference}
            now={now}
          />
        ))}
        {!listed.length ? <EmptyBlock title={emptyTitles[filter]} /> : null}
      </div>
    </WorkspacePage>
  )
}
